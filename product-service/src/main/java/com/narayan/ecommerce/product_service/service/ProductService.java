package com.narayan.ecommerce.product_service.service;

import com.narayan.ecommerce.product_service.dto.PageResponse;
import com.narayan.ecommerce.product_service.dto.ProductRequest;
import com.narayan.ecommerce.product_service.dto.ProductResponse;
import com.narayan.ecommerce.product_service.exception.ProductNotFoundException;
import com.narayan.ecommerce.product_service.model.Product;
import com.narayan.ecommerce.product_service.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ProductRepository repository;

    public PageResponse<ProductResponse> list(String q, String category, int page, int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("createdAt").descending());

        Page<Product> result;
        if (q != null && !q.isBlank()) {
            result = repository.findByNameContainingIgnoreCase(q.trim(), pageable);
        } else if (category != null && !category.isBlank()) {
            result = repository.findByCategoryIgnoreCase(category.trim(), pageable);
        } else {
            result = repository.findAll(pageable);
        }
        return PageResponse.from(result, ProductResponse::from);
    }

    public ProductResponse get(String id) {
        return ProductResponse.from(find(id));
    }

    public ProductResponse create(ProductRequest request) {
        Instant now = Instant.now();
        Product product = Product.builder()
                .name(request.name().trim())
                .description(request.description())
                .price(request.price())
                .category(request.category().trim().toLowerCase())
                .createdAt(now)
                .updatedAt(now)
                .build();
        return ProductResponse.from(repository.save(product));
    }

    public ProductResponse update(String id, ProductRequest request) {
        Product product = find(id);
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setCategory(request.category().trim().toLowerCase());
        product.setUpdatedAt(Instant.now());
        return ProductResponse.from(repository.save(product));
    }

    public void delete(String id) {
        repository.delete(find(id));
    }

    private Product find(String id) {
        return repository.findById(id).orElseThrow(() -> new ProductNotFoundException(id));
    }
}