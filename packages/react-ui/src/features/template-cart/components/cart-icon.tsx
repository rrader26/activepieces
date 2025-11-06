import { ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTemplateCartStore } from '../lib/template-cart-store';
import { cn } from '@/lib/utils';

interface CartIconProps {
  onClick: () => void;
  className?: string;
}

export function CartIcon({ onClick, className }: CartIconProps) {
  const itemCount = useTemplateCartStore((state) => state.getItemCount());
  
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={cn('relative', className)}
    >
      <ShoppingCart className="size-5" />
      {itemCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -top-1 -right-1 size-5 flex items-center justify-center p-0 text-xs"
        >
          {itemCount > 99 ? '99+' : itemCount}
        </Badge>
      )}
    </Button>
  );
}

