package com.inventory.service;

import com.inventory.dto.StockTransactionRequest;
import com.inventory.dto.StockTransactionResponse;
import com.inventory.entity.StockTransactionType;

import java.util.List;

public interface StockService {
    StockTransactionResponse stockIn(StockTransactionRequest request);
    StockTransactionResponse stockOut(StockTransactionRequest request);
    List<StockTransactionResponse> getTransactions(Long productId, StockTransactionType type);
    List<StockTransactionResponse> getRecentTransactions(int limit);
}

