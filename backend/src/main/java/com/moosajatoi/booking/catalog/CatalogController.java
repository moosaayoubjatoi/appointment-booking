package com.moosajatoi.booking.catalog;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.moosajatoi.booking.catalog.CatalogDtos.ServiceRequest;
import com.moosajatoi.booking.catalog.CatalogDtos.ServiceView;

import jakarta.validation.Valid;

@RestController
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    /** Public: what customers can book. */
    @GetMapping("/api/services")
    public List<ServiceView> active() {
        return catalog.listActive();
    }

    @GetMapping("/api/admin/services")
    public List<ServiceView> all() {
        return catalog.listAll();
    }

    @PostMapping("/api/admin/services")
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceView create(@Valid @RequestBody ServiceRequest req) {
        return catalog.create(req);
    }

    @PutMapping("/api/admin/services/{id}")
    public ServiceView update(@PathVariable long id, @Valid @RequestBody ServiceRequest req) {
        return catalog.update(id, req);
    }
}
