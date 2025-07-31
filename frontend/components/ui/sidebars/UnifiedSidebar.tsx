"use client";

import React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { BaseSidebarProps } from "./types";

export const UnifiedSidebar: React.FC<BaseSidebarProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'lg',
  type = 'sheet',
  showCloseButton = true,
  className,
}) => {
  const getSizeClass = () => {
    const sizes = {
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      xl: 'max-w-xl',
      '2xl': 'max-w-2xl',
    };
    return sizes[size];
  };

  if (type === 'dialog') {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className={cn(getSizeClass(), "max-h-[85vh] overflow-hidden flex flex-col p-0", className)}>
          <DialogHeader className="px-6 py-4 border-b">
            <DialogTitle className="text-xl">{title}</DialogTitle>
            {description && (
              <DialogDescription className="text-base mt-2">
                {description}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent 
        className={cn("w-full p-0", getSizeClass(), className)} 
        side="right"
      >
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b">
            <SheetTitle className="text-xl">{title}</SheetTitle>
            {description && (
              <SheetDescription className="text-base mt-2">
                {description}
              </SheetDescription>
            )}
          </SheetHeader>
          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};