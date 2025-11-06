import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { t } from 'i18next';
import { Plus, Pencil, Trash, Tag, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';

import { DashboardPageHeader } from '@/components/custom/dashboard-page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ConfirmationDeleteDialog } from '@/components/delete-dialog';
import { templateCategoryApi, TemplateCategory } from '@/features/template-categories/lib/template-category-api';
import { useIsSystemAdmin } from '@/hooks/authorization-hooks';

export default function TemplateCategoriesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSystemAdmin = useIsSystemAdmin();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');

  const { data: categories, isLoading } = useQuery({
    queryKey: ['template-categories-admin'],
    queryFn: () => templateCategoryApi.list(true), // Include inactive
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => templateCategoryApi.create({
      name,
      description: categoryDescription || null,
      platformId: null, // Global category
    }),
    onSuccess: () => {
      toast({
        title: t('Category Created'),
        description: t('The template category has been created successfully.'),
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['template-categories'] });
      queryClient.invalidateQueries({ queryKey: ['template-categories-admin'] });
      setCreateDialogOpen(false);
      setCategoryName('');
      setCategoryDescription('');
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error?.response?.data?.error || error?.message || t('Failed to create category'),
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, description, isActive }: { id: string; name: string; description: string | null; isActive: boolean }) =>
      templateCategoryApi.update(id, {
        name,
        description,
        isActive,
      }),
    onSuccess: () => {
      toast({
        title: t('Category Updated'),
        description: t('The template category has been updated successfully.'),
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['template-categories'] });
      queryClient.invalidateQueries({ queryKey: ['template-categories-admin'] });
      setEditDialogOpen(false);
      setSelectedCategory(null);
      setCategoryName('');
      setCategoryDescription('');
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error?.response?.data?.error || error?.message || t('Failed to update category'),
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => templateCategoryApi.delete(id),
    onSuccess: () => {
      toast({
        title: t('Category Deleted'),
        description: t('The template category has been deleted successfully.'),
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['template-categories'] });
      queryClient.invalidateQueries({ queryKey: ['template-categories-admin'] });
      setDeleteDialogOpen(false);
      setSelectedCategory(null);
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error?.response?.data?.error || error?.message || t('Failed to delete category. Make sure no templates are using this category.'),
        variant: 'destructive',
      });
    },
  });

  const handleCreate = () => {
    if (categoryName.trim()) {
      createMutation.mutate(categoryName.trim());
    }
  };

  const handleEdit = () => {
    if (selectedCategory && categoryName.trim()) {
      updateMutation.mutate({
        id: selectedCategory.id,
        name: categoryName.trim(),
        description: categoryDescription.trim() || null,
        isActive: selectedCategory.isActive,
      });
    }
  };

  const handleDelete = async () => {
    if (selectedCategory) {
      await deleteMutation.mutateAsync(selectedCategory.id);
    }
  };

  const openEditDialog = (category: TemplateCategory) => {
    setSelectedCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (category: TemplateCategory) => {
    setSelectedCategory(category);
    setDeleteDialogOpen(true);
  };

  const toggleActive = (category: TemplateCategory) => {
    updateMutation.mutate({
      id: category.id,
      name: category.name,
      description: category.description,
      isActive: !category.isActive,
    });
  };

  const columns = [
    {
      accessorKey: 'name',
      header: ({ column }: { column: any }) => (
        <DataTableColumnHeader column={column} title={t('Name')} />
      ),
      cell: ({ row }: { row: any }) => (
        <div className="flex items-center gap-2">
          <Tag className="size-4 text-muted-foreground" />
          <span className="font-medium">{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: 'description',
      header: ({ column }: { column: any }) => (
        <DataTableColumnHeader column={column} title={t('Description')} />
      ),
      cell: ({ row }: { row: any }) => (
        <div className="text-sm text-muted-foreground">
          {row.original.description || t('No description')}
        </div>
      ),
    },
    {
      accessorKey: 'isActive',
      header: ({ column }: { column: any }) => (
        <DataTableColumnHeader column={column} title={t('Status')} />
      ),
      cell: ({ row }: { row: any }) => {
        const category = row.original as TemplateCategory;
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={category.isActive}
              onCheckedChange={() => toggleActive(category)}
              disabled={updateMutation.isPending}
            />
            {category.isActive ? (
              <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300">
                <CheckCircle2 className="mr-1 size-3" />
                {t('Active')}
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-gray-50 text-gray-700 dark:bg-gray-900 dark:text-gray-300">
                <XCircle className="mr-1 size-3" />
                {t('Inactive')}
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: t('Actions'),
      cell: ({ row }: { row: any }) => {
        const category = row.original as TemplateCategory;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openEditDialog(category)}
              disabled={updateMutation.isPending}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openDeleteDialog(category)}
              disabled={deleteMutation.isPending}
            >
              <Trash className="size-4 text-destructive" />
            </Button>
          </div>
        );
      },
    },
  ];

  if (!isSystemAdmin) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('Access Denied')}</CardTitle>
            <CardDescription>
              {t('This page is only available to System Administrators')}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title={t('Template Categories')}
        description={t('Manage template categories for the marketplace')}
      >
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 size-4" />
          {t('Create Category')}
        </Button>
      </DashboardPageHeader>

      <DataTable
        columns={columns}
        page={{
          data: categories || [],
          next: null,
          previous: null,
        }}
        isLoading={isLoading}
        emptyStateIcon={<Tag className="size-14" />}
        emptyStateTextTitle={t('No categories found')}
        emptyStateTextDescription={t('Create your first template category to get started')}
      />

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Create Template Category')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="categoryName">{t('Category Name')} *</Label>
              <Input
                id="categoryName"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder={t('e.g., E-commerce, Marketing')}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="categoryDescription">{t('Description')}</Label>
              <Textarea
                id="categoryDescription"
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
                placeholder={t('Describe what types of templates belong to this category')}
                className="mt-2"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateDialogOpen(false);
                setCategoryName('');
                setCategoryDescription('');
              }}
            >
              {t('Cancel')}
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!categoryName.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? t('Creating...') : t('Create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Edit Template Category')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="editCategoryName">{t('Category Name')} *</Label>
              <Input
                id="editCategoryName"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder={t('e.g., E-commerce, Marketing')}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="editCategoryDescription">{t('Description')}</Label>
              <Textarea
                id="editCategoryDescription"
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
                placeholder={t('Describe what types of templates belong to this category')}
                className="mt-2"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialogOpen(false);
                setSelectedCategory(null);
                setCategoryName('');
                setCategoryDescription('');
              }}
            >
              {t('Cancel')}
            </Button>
            <Button
              onClick={handleEdit}
              disabled={!categoryName.trim() || updateMutation.isPending}
            >
              {updateMutation.isPending ? t('Updating...') : t('Update')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        mutationFn={handleDelete}
        title={t('Delete Category')}
        message={t('Are you sure you want to delete this category? This action cannot be undone. Make sure no templates are using this category.')}
        entityName={selectedCategory?.name || ''}
        buttonText={t('Delete')}
        showToast={true}
        isDanger={true}
      />
    </div>
  );
}

