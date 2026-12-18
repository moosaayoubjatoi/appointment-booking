package com.moosajatoi.booking.catalog;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceOfferingRepository extends JpaRepository<ServiceOffering, Long> {

    List<ServiceOffering> findByActiveTrueOrderByNameAsc();

    List<ServiceOffering> findAllByOrderByNameAsc();
}
