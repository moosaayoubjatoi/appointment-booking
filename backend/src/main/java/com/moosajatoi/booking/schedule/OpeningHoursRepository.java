package com.moosajatoi.booking.schedule;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OpeningHoursRepository extends JpaRepository<OpeningHours, Integer> {

    List<OpeningHours> findAllByOrderByDayOfWeekAsc();
}
