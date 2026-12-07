package com.inventory.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SupplierRequest(
    @NotBlank(message = "Supplier name is required")
    @Size(max = 150, message = "Supplier name must not exceed 150 characters")
    String name,

    @Size(max = 100, message = "Contact person must not exceed 100 characters")
    String contactPerson,

    @Email(message = "Invalid email format")
    @Size(max = 120, message = "Email must not exceed 120 characters")
    String email,

    @Size(max = 40, message = "Phone must not exceed 40 characters")
    String phone,

    @Size(max = 300, message = "Address must not exceed 300 characters")
    String address
) {}

