package com.moosajatoi.booking.booking;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    /** Active bookings that touch the range [from, to): they block those times. */
    @Query("""
            select b from Booking b
            where b.status = com.moosajatoi.booking.booking.BookingStatus.BOOKED
              and b.startTime < :to and b.endTime > :from
            order by b.startTime""")
    List<Booking> findActiveBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** All bookings of one day for the admin, with customer and service loaded in the same query. */
    @Query("""
            select b from Booking b join fetch b.customer join fetch b.service
            where b.startTime >= :from and b.startTime < :to
            order by b.startTime""")
    List<Booking> findDayWithDetails(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            select b from Booking b join fetch b.service
            where b.customer.id = :customerId
            order by b.startTime desc""")
    List<Booking> findByCustomer(@Param("customerId") long customerId);
}
