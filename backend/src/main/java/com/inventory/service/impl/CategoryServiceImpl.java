package com.inventory.service.impl;

import com.inventory.dto.CategoryRequest;
import com.inventory.dto.CategoryResponse;
import com.inventory.dto.ProductResponse;
import com.inventory.entity.Category;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.service.CategoryService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final InventoryMapper mapper;

    public CategoryServiceImpl(
        CategoryRepository categoryRepository,
        ProductRepository productRepository,
        InventoryMapper mapper
    ) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.mapper = mapper;
    }

    @Override
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
            .map(cat -> mapper.toCategoryResponse(
                cat,
                productRepository.countByCategoryId(cat.getId()),
                productRepository.sumQuantityByCategoryId(cat.getId())
            ))
            .toList();
    }

    @Override
    public CategoryResponse getCategoryById(Long id) {
        Category category = findCategoryOrThrow(id);
        return mapper.toCategoryResponse(
            category,
            productRepository.countByCategoryId(id),
            productRepository.sumQuantityByCategoryId(id)
        );
    }

    @Override
    public List<ProductResponse> getProductsByCategory(Long id) {
        findCategoryOrThrow(id);
        return productRepository.findByCategoryIdWithCategory(id).stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Override
    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String trimmedName = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new DuplicateResourceException("Category with name '" + trimmedName + "' already exists.");
        }

        Category category = new Category(trimmedName, request.description() != null ? request.description().trim() : null);
        Category saved = categoryRepository.save(category);
        return mapper.toCategoryResponse(saved, 0, 0);
    }

    @Override
    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = findCategoryOrThrow(id);
        String trimmedName = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, id)) {
            throw new DuplicateResourceException("Category with name '" + trimmedName + "' already exists.");
        }

        category.setName(trimmedName);
        category.setDescription(request.description() != null ? request.description().trim() : null);
        Category saved = categoryRepository.save(category);

        return mapper.toCategoryResponse(
            saved,
            productRepository.countByCategoryId(id),
            productRepository.sumQuantityByCategoryId(id)
        );
    }

    @Override
    @Transactional
    public void deleteCategory(Long id) {
        Category category = findCategoryOrThrow(id);
        long productCount = productRepository.countByCategoryId(id);
        if (productCount > 0) {
            throw new BadRequestException(
                "Cannot delete category '" + category.getName() + "' because it has " + productCount + " assigned product(s)."
            );
        }
        categoryRepository.delete(category);
    }

    private Category findCategoryOrThrow(Long id) {
        return categoryRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
    }
}

