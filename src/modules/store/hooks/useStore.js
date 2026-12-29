import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import StoreService from '../services/store-service';

const storeKeys = {
    all: ['store'],
    categories: () => [...storeKeys.all, 'categories'],
    products: (params) => [...storeKeys.all, 'products', params],
    product: (id) => [...storeKeys.all, 'product', id],
};

export const useCategories = () => useQuery({
    queryKey: storeKeys.categories(),
    queryFn: () => StoreService.getCategories(),
    staleTime: 10 * 60 * 1000,
});

/** Hidden categories included (admins only). */
export const useAllCategories = () => useQuery({
    queryKey: [...storeKeys.categories(), 'all'],
    queryFn: () => StoreService.getAllCategories(),
});

export const useSaveCategory = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data) => StoreService.saveCategory(data),
        onSuccess: () => qc.invalidateQueries({ queryKey: storeKeys.all }),
    });
};

export const useProducts = (params = {}) => useQuery({
    queryKey: storeKeys.products(params),
    queryFn: () => StoreService.getProducts(params),
});

export const useProductBySlug = (slug) => useQuery({
    queryKey: storeKeys.product(slug),
    queryFn: () => StoreService.getProductBySlug(slug),
    enabled: !!slug,
});

export const useCreateProduct = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ data, images }) => StoreService.createProduct({ data, images }),
        onSuccess: () => qc.invalidateQueries({ queryKey: storeKeys.all }),
    });
};

export const useUpdateProduct = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data, images, removedImageIds = [] }) => {
            const updated = await StoreService.updateProduct(id, { data, images });
            await Promise.all(removedImageIds.map((imageId) => StoreService.deleteProductImage(id, imageId)));
            return updated;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: storeKeys.all }),
    });
};

export const useDeleteProduct = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => StoreService.deleteProduct(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: storeKeys.all }),
    });
};
