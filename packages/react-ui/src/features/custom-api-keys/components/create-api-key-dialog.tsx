import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { t } from 'i18next';
import { Copy, Key, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { customApiKeyHooks } from '../lib/custom-api-key-hooks';
import { CreateCustomApiKeyRequest } from '../lib/custom-api-key-api';
import { toast } from 'sonner';

const createApiKeySchema = z.object({
  name: z.string().min(1, t('Name is required')).max(100, t('Name must be less than 100 characters')),
  description: z.string().max(500, t('Description must be less than 500 characters')).optional(),
  permissions: z.array(z.string()).optional(),
  expiresAt: z.string().optional(),
});

type CreateApiKeyFormData = z.infer<typeof createApiKeySchema>;

const AVAILABLE_PERMISSIONS = [
  { value: 'read', label: t('Read') },
  { value: 'write', label: t('Write') },
  { value: 'delete', label: t('Delete') },
  { value: 'admin', label: t('Admin') },
  { value: '*', label: t('All Permissions') },
];

interface CreateApiKeyDialogProps {
  children: React.ReactNode;
  onCreate: () => void;
}

export const CreateApiKeyDialog = ({ children, onCreate }: CreateApiKeyDialogProps) => {
  const [open, setOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);

  const form = useForm<CreateApiKeyFormData>({
    resolver: zodResolver(createApiKeySchema),
    defaultValues: {
      name: '',
      description: '',
      permissions: ['read'],
      expiresAt: '',
    },
  });

  const createMutation = customApiKeyHooks.useCreate();

  const onSubmit = async (data: CreateApiKeyFormData) => {
    const request: CreateCustomApiKeyRequest = {
      name: data.name,
      description: data.description || undefined,
      permissions: data.permissions,
      expiresAt: data.expiresAt || undefined,
    };

    try {
      const result = await createMutation.mutateAsync(request);
      setCreatedKey(result.secret);
      setShowSecret(true);
      onCreate();
    } catch (error) {
      console.error('Failed to create API key:', error);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('Copied to clipboard'));
    } catch (error) {
      console.error('Failed to copy:', error);
      toast.error(t('Failed to copy to clipboard'));
    }
  };

  const handleClose = () => {
    setOpen(false);
    setCreatedKey(null);
    setShowSecret(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="size-5" />
            {createdKey ? t('API Key Created') : t('Create API Key')}
          </DialogTitle>
        </DialogHeader>

        {createdKey && showSecret ? (
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">
                {t('Your API key has been created. Copy it now as you won\'t be able to see it again.')}
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 p-2 bg-background rounded border text-sm font-mono break-all">
                  {createdKey}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(createdKey)}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose}>
                {t('Done')}
              </Button>
            </div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('Name')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('My API Key')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('Description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('Optional description for this API key')}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="permissions"
                render={() => (
                  <FormItem>
                    <FormLabel>{t('Permissions')}</FormLabel>
                    <FormDescription>
                      {t('Select the permissions this API key should have')}
                    </FormDescription>
                    <div className="space-y-2">
                      {AVAILABLE_PERMISSIONS.map((permission) => (
                        <FormField
                          key={permission.value}
                          control={form.control}
                          name="permissions"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(permission.value)}
                                  onCheckedChange={(checked) => {
                                    const currentPermissions = field.value || [];
                                    if (checked) {
                                      field.onChange([...currentPermissions, permission.value]);
                                    } else {
                                      field.onChange(
                                        currentPermissions.filter((p) => p !== permission.value)
                                      );
                                    }
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                {permission.label}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="expiresAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('Expiration Date')}</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {t('Optional expiration date for this API key')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={handleClose}>
                  {t('Cancel')}
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? t('Creating...') : t('Create API Key')}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};

