// Toaster global con cierre accesible y tiempos de lectura breves.
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      closeButton
      visibleToasts={3}
      className="toaster group"
      toastOptions={{
        duration: 5000,
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
          closeButton:
            '!left-auto !right-2 !top-2 !translate-x-0 !translate-y-0 text-muted-foreground hover:text-foreground [&>svg]:h-4 [&>svg]:w-4',
          success: 'border-exito/30 bg-exito/10 text-exito',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
