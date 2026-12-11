import type { AdminMember, Book, MemberName, RecipeDetail, RecipeSummary } from '@br/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from './client.js';

export const keys = {
  recipes: ['recipes'] as const,
  recipe: (id: string) => ['recipe', id] as const,
  members: ['members'] as const,
  adminMembers: ['admin-members'] as const,
  books: ['books'] as const,
  book: (id: string) => ['book', id] as const,
};

export const useRecipes = () =>
  useQuery({ queryKey: keys.recipes, queryFn: async () => (await api<{ recipes: RecipeSummary[] }>('/recipes')).recipes });

export const useRecipe = (id: string) =>
  useQuery({ queryKey: keys.recipe(id), queryFn: () => api<RecipeDetail>(`/recipes/${id}`) });

export const useMemberNames = () =>
  useQuery({ queryKey: keys.members, queryFn: async () => (await api<{ members: MemberName[] }>('/members')).members });

export const useAdminMembers = () =>
  useQuery({ queryKey: keys.adminMembers, queryFn: async () => (await api<{ members: AdminMember[] }>('/admin/members')).members });

export const useBooks = () =>
  useQuery({ queryKey: keys.books, queryFn: async () => (await api<{ books: Book[] }>('/books')).books });

export const useBook = (id: string | null) =>
  useQuery({
    queryKey: keys.book(id ?? 'new'),
    enabled: id !== null,
    queryFn: () => api<{ book: Book; canEdit: boolean }>(`/books/${id ?? ''}`),
  });
