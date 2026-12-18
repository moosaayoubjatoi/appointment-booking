package com.moosajatoi.booking.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface BookingLockRepository extends JpaRepository<BookingLock, Integer> {

    /**
     * SELECT ... FOR UPDATE on the lock row. A second transaction that calls this waits here
     * until the first one commits or rolls back.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from BookingLock l where l.id = 1")
    BookingLock acquire();
}
