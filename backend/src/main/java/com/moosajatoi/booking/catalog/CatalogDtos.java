package com.moosajatoi.booking.catalog;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record ServiceView(Long id, String name, int durationMinutes, BigDecimal price, boolean active) {
        public static ServiceView of(ServiceOffering s) {
            return new ServiceView(s.getId(), s.getName(), s.getDurationMinutes(), s.getPrice(), s.isActive());
        }
    }

    public record ServiceRequest(
            @NotBlank @Size(max = 100) String name,
            @Min(15) @Max(240) int durationMinutes,
            @NotNull @DecimalMin("0.00") BigDecimal price,
            boolean active) {
    }
}
