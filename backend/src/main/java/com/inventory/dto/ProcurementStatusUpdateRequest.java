package com.inventory.dto;

import com.inventory.entity.ProcurementStatus;
import jakarta.validation.constraints.NotNull;

public record ProcurementStatusUpdateRequest(
    @NotNull(message = "Status is required")
    ProcurementStatus status
) {}

