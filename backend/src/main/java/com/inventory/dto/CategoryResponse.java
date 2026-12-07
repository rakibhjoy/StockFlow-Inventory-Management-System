package com.inventory.dto;

import java.time.LocalDateTime;

public record CategoryResponse(
    Long id,
    String name,
    String description,
    long productCount,
    long totalStock,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}

