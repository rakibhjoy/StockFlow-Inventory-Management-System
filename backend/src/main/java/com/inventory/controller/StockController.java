package com.inventory.controller;

import com.inventory.dto.StockTransactionRequest;
import com.inventory.dto.StockTransactionResponse;
import com.inventory.entity.StockTransactionType;
import com.inventory.service.StockService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @PostMapping("/in")
    public ResponseEntity<StockTransactionResponse> stockIn(@Valid @RequestBody StockTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockService.stockIn(request));
    }

    @PostMapping("/out")
    public ResponseEntity<StockTransactionResponse> stockOut(@Valid @RequestBody StockTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockService.stockOut(request));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<StockTransactionResponse>> getTransactions(
        @RequestParam(required = false) Long productId,
        @RequestParam(required = false) StockTransactionType type
    ) {
        return ResponseEntity.ok(stockService.getTransactions(productId, type));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<StockTransactionResponse>> getRecentTransactions(
        @RequestParam(defaultValue = "10") int limit
    ) {
        return ResponseEntity.ok(stockService.getRecentTransactions(limit));
    }
}

