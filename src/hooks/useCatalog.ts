import { useQuery } from '@tanstack/react-query';
import { productService } from '../services/productService';

export function useCatalog() {
  return useQuery({
    queryKey: ['catalog'],
    queryFn: () => productService.getCatalog(),
    staleTime: 30_000,
  });
}
