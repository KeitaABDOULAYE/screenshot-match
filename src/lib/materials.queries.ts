import { queryOptions } from '@tanstack/react-query';
import { normalizeMaterialFilters } from '@/lib/materials';
import { listMaterials } from '@/lib/materials.functions';
export const materialsQuery = (filters: ReturnType<typeof normalizeMaterialFilters>)=>queryOptions({queryKey:['materials',filters],queryFn:()=>listMaterials({data:filters}),staleTime:60000});