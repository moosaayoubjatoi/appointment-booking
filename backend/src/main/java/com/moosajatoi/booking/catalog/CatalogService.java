package com.moosajatoi.booking.catalog;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moosajatoi.booking.catalog.CatalogDtos.ServiceRequest;
import com.moosajatoi.booking.catalog.CatalogDtos.ServiceView;
import com.moosajatoi.booking.common.BadRequestException;
import com.moosajatoi.booking.common.NotFoundException;
import com.moosajatoi.booking.config.BookingRules;

@Service
public class CatalogService {

    private final ServiceOfferingRepository repo;
    private final BookingRules rules;

    public CatalogService(ServiceOfferingRepository repo, BookingRules rules) {
        this.repo = repo;
        this.rules = rules;
    }

    @Transactional(readOnly = true)
    public List<ServiceView> listActive() {
        return repo.findByActiveTrueOrderByNameAsc().stream().map(ServiceView::of).toList();
    }

    @Transactional(readOnly = true)
    public List<ServiceView> listAll() {
        return repo.findAllByOrderByNameAsc().stream().map(ServiceView::of).toList();
    }

    @Transactional(readOnly = true)
    public ServiceOffering getActive(long id) {
        ServiceOffering s = repo.findById(id).orElseThrow(() -> new NotFoundException("Service not found."));
        if (!s.isActive()) {
            throw new BadRequestException("This service can no longer be booked.");
        }
        return s;
    }

    @Transactional
    public ServiceView create(ServiceRequest req) {
        checkDuration(req.durationMinutes());
        return ServiceView.of(repo.save(new ServiceOffering(req.name().trim(), req.durationMinutes(), req.price(), req.active())));
    }

    /** Services are never deleted (old bookings point to them); set active = false to hide one. */
    @Transactional
    public ServiceView update(long id, ServiceRequest req) {
        checkDuration(req.durationMinutes());
        ServiceOffering s = repo.findById(id).orElseThrow(() -> new NotFoundException("Service not found."));
        s.update(req.name().trim(), req.durationMinutes(), req.price(), req.active());
        return ServiceView.of(s);
    }

    /** Durations must fit the slot grid (15 minutes), so every slot starts on :00, :15, :30 or :45. */
    private void checkDuration(int minutes) {
        if (minutes % rules.slotStepMinutes() != 0) {
            throw new BadRequestException("Duration must be a multiple of " + rules.slotStepMinutes() + " minutes.");
        }
    }
}
