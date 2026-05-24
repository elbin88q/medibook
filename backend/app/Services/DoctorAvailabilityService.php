<?php

namespace App\Services;

use App\Models\Doctor;
use App\Models\ScheduleSlot;
use Carbon\Carbon;

class DoctorAvailabilityService
{
    public function isWeekend(string $date): bool
    {
        return in_array(Carbon::parse($date)->dayOfWeek, [Carbon::SATURDAY, Carbon::SUNDAY], true);
    }

    /** Remove non-booked weekend slots; GPs are Mon–Fri only. */
    public function purgeWeekendSlots(Doctor $doctor, int $daysAhead = 90): void
    {
        for ($i = 0; $i < $daysAhead; $i++) {
            $dateStr = now()->copy()->addDays($i)->toDateString();
            if (!$this->isWeekend($dateStr)) {
                continue;
            }
            ScheduleSlot::where('doctor_id', $doctor->id)
                ->where('date', $dateStr)
                ->whereIn('type', ['available', 'blocked'])
                ->delete();
        }
    }

    private const WEEKDAY_KEYS = [
        0 => 'sun',
        1 => 'mon',
        2 => 'tue',
        3 => 'wed',
        4 => 'thu',
        5 => 'fri',
        6 => 'sat',
    ];

    /**
     * Bookable hours for one weekday from default_hours value (e.g. "9:00-17:00" or legacy "9-17").
     *
     * @return int[]
     */
    public function hoursForDay(string $rangeValue): array
    {
        $rangeValue = trim($rangeValue);

        if (preg_match('/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/', $rangeValue, $m)) {
            $startH = (int) $m[1];
            $endH = (int) $m[3];
            $endMin = (int) $m[4];

            if ($startH > $endH || ($startH === $endH && $endMin === 0)) {
                return [];
            }

            // e.g. 9:00–17:00 → last bookable hour is 17 (5:00 PM)
            $lastH = $endH;
            if ($endMin === 0 && $endH > $startH) {
                $lastH = $endH;
            } elseif ($endMin === 30) {
                $lastH = $endH;
            }

            $hours = [];
            for ($h = $startH; $h <= $lastH; $h++) {
                $hours[] = $h;
            }

            return $hours;
        }

        if (preg_match('/^(\d{1,2})-(\d{1,2})$/', $rangeValue, $m)) {
            $start = (int) $m[1];
            $end = (int) $m[2];
            if ($start > $end) {
                return [];
            }

            // Legacy "9-17" = 9:00 AM through 5:00 PM inclusive
            return range($start, $end);
        }

        return [];
    }

    /**
     * Map of Y-m-d => ["9:00 AM", "10:00 AM", ...] for patient booking (settings + blocks).
     */
    public function buildAvailableTimesMap(Doctor $doctor, int $daysAhead = 56): array
    {
        $hours = $doctor->default_hours ?? [];
        if ($hours === []) {
            return $this->availableTimesFromSlotsOnly($doctor);
        }

        $blocked = ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', '>=', now()->toDateString())
            ->whereIn('type', ['blocked', 'booked'])
            ->get();

        $blockedIndex = [];
        foreach ($blocked as $slot) {
            $blockedIndex[$slot->date->format('Y-m-d')][$slot->hour] = true;
        }

        $map = [];

        for ($i = 0; $i < $daysAhead; $i++) {
            $date = now()->copy()->addDays($i)->startOfDay();
            $dateStr = $date->toDateString();
            if ($this->isWeekend($dateStr)) {
                continue;
            }
            $weekKey = self::WEEKDAY_KEYS[$date->dayOfWeek] ?? null;

            if (!$weekKey || !isset($hours[$weekKey])) {
                continue;
            }

            foreach ($this->hoursForDay($hours[$weekKey]) as $hour) {
                if (isset($blockedIndex[$dateStr][$hour])) {
                    continue;
                }
                $time = $this->hourToLabel($hour);
                if (!in_array($time, $map[$dateStr] ?? [], true)) {
                    $map[$dateStr][] = $time;
                }
            }
        }

        $extra = ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', '>=', now()->toDateString())
            ->where('type', 'available')
            ->get();

        foreach ($extra as $slot) {
            $key = $slot->date->format('Y-m-d');
            if ($this->isWeekend($key)) {
                continue;
            }
            $time = $this->hourToLabel((int) $slot->hour);
            if (!in_array($time, $map[$key] ?? [], true)) {
                $map[$key][] = $time;
            }
        }

        foreach ($map as $key => $times) {
            usort($map[$key], fn ($a, $b) => strtotime($a) <=> strtotime($b));
        }

        return $map;
    }

    public function isBookable(Doctor $doctor, string $date, int $hour): bool
    {
        if ($this->isWeekend($date)) {
            return false;
        }

        $blocked = ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', $date)
            ->where('hour', $hour)
            ->whereIn('type', ['blocked', 'booked'])
            ->exists();

        if ($blocked) {
            return false;
        }

        $hours = $doctor->default_hours ?? [];
        $weekKey = self::WEEKDAY_KEYS[Carbon::parse($date)->dayOfWeek] ?? null;

        if ($weekKey && isset($hours[$weekKey])) {
            if (in_array($hour, $this->hoursForDay($hours[$weekKey]), true)) {
                return true;
            }
        }

        return ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', $date)
            ->where('hour', $hour)
            ->where('type', 'available')
            ->exists();
    }

    public function syncFromDefaultHours(Doctor $doctor, int $days = 28): void
    {
        $hours = $doctor->default_hours ?? [];
        if ($hours === []) {
            return;
        }

        $this->purgeWeekendSlots($doctor, $days);

        for ($i = 0; $i < $days; $i++) {
            $date = now()->copy()->addDays($i)->startOfDay();
            $dateStr = $date->toDateString();
            if ($this->isWeekend($dateStr)) {
                continue;
            }
            $weekKey = self::WEEKDAY_KEYS[$date->dayOfWeek] ?? null;

            if (!$weekKey || !isset($hours[$weekKey])) {
                ScheduleSlot::where('doctor_id', $doctor->id)
                    ->where('date', $dateStr)
                    ->where('type', 'available')
                    ->delete();
                continue;
            }

            $wanted = $this->hoursForDay($hours[$weekKey]);
            if ($wanted === []) {
                continue;
            }

            foreach ($wanted as $hour) {
                $existing = ScheduleSlot::where('doctor_id', $doctor->id)
                    ->where('date', $dateStr)
                    ->where('hour', $hour)
                    ->first();

                if ($existing && in_array($existing->type, ['booked', 'blocked'], true)) {
                    continue;
                }

                ScheduleSlot::updateOrCreate(
                    [
                        'doctor_id' => $doctor->id,
                        'date' => $dateStr,
                        'hour' => $hour,
                    ],
                    [
                        'type' => 'available',
                        'patient_name' => null,
                        'reason' => null,
                    ]
                );
            }

            ScheduleSlot::where('doctor_id', $doctor->id)
                ->where('date', $dateStr)
                ->where('type', 'available')
                ->whereNotIn('hour', $wanted)
                ->delete();
        }
    }

    private function availableTimesFromSlotsOnly(Doctor $doctor): array
    {
        $slots = ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', '>=', now()->toDateString())
            ->where('type', 'available')
            ->orderBy('date')
            ->orderBy('hour')
            ->get();

        $map = [];
        foreach ($slots as $slot) {
            $key = $slot->date->format('Y-m-d');
            $time = $this->hourToLabel((int) $slot->hour);
            if (!in_array($time, $map[$key] ?? [], true)) {
                $map[$key][] = $time;
            }
        }

        return $map;
    }

    private function hourToLabel(int $hour): string
    {
        return Carbon::createFromTime($hour, 0)->format('g:i A');
    }
}
