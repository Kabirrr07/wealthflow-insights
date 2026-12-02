import { useState, useCallback, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmOptions {
  title: string;
  description: ReactNode;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  destructive?: boolean | undefined;
}

interface ConfirmState {
  open: boolean;
  resolve: ((value: boolean) => void) | null;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  destructive?: boolean | undefined;
  title: string;
  description: ReactNode;
}

export function useConfirm() {
  const [state, setState] = useState<ConfirmState>({
    open: false,
    title: "",
    description: "",
    resolve: null,
  });

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setState({
        open: true,
        resolve,
        confirmLabel: options.confirmLabel,
        cancelLabel: options.cancelLabel,
        destructive: options.destructive ?? true,
        title: options.title,
        description: options.description,
      });
    });
  }, []);

  const handleClose = useCallback(
    (result: boolean) => {
      state.resolve?.(result);
      setState((s) => ({ ...s, open: false, resolve: null }));
    },
    [state],
  );

  const dialog = (
    <AlertDialog open={state.open} onOpenChange={(o) => !o && handleClose(false)}>
      <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base sm:text-lg">{state.title}</AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-muted-foreground">
            {state.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel
            onClick={() => handleClose(false)}
            className="mt-0 sm:mt-0 h-9 rounded-lg"
          >
            {state.cancelLabel ?? "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => handleClose(true)}
            className={`h-9 rounded-lg ${
              state.destructive
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            {state.confirmLabel ?? "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm, dialog };
}
