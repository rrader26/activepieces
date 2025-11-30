import { cn } from '../lib/utils';
import { customBrandingHooks } from '@/features/custom-branding/lib/custom-branding-hooks';

type ShowPoweredByProps = {
  show: boolean;
  position?: 'sticky' | 'absolute' | 'static';
};
const ShowPoweredBy = ({ show, position = 'sticky' }: ShowPoweredByProps) => {
  const { data: branding } = customBrandingHooks.useGet();
  
  if (!show) {
    return null;
  }
  
  // Only show if custom branding is configured - never show default Activepieces branding
  if (!branding?.platformName) {
    return null;
  }
  
  // Use custom branding from admin settings
  const platformName = branding.platformName;
  const logoUrl = branding.logoIconUrl || branding.logoUrl;
  
  return (
    <div
      className={cn(
        'bottom-3 right-5 pointer-events-none z-[10000]',
        position,
        {
          '-mt-[30px]': position === 'sticky',
          'mr-5': position === 'sticky',
        },
      )}
    >
      <div
        className={cn(
          'justify-end p-1 text-muted-foreground/70 text-sm items-center flex gap-1 transition group ',
          {
            'justify-center': position === 'static',
          },
        )}
      >
        <div className=" text-sm transition">Built with</div>
        <div className="justify-center flex items-center gap-1">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={platformName}
              className="w-4 h-4 object-contain"
            />
          ) : null}
          <div className="font-semibold">{platformName}</div>
        </div>
      </div>
    </div>
  );
};

ShowPoweredBy.displayName = 'ShowPoweredBy';
export { ShowPoweredBy };
