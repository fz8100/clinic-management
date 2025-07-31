"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { Search, ChevronDown, X, Loader2 } from "lucide-react";
import { Input } from "./input";
import { Button } from "./button";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "@/lib/utils";

interface SearchableDropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  isDisabled?: boolean;
}

interface SearchableDropdownProps {
  placeholder?: string;
  options: SearchableDropdownOption[];
  value?: string;
  onValueChange: (value: string) => void;
  onSearch?: (query: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  noOptionsText?: string;
  loadingText?: string;
  searchPlaceholder?: string;
  className?: string;
  popoverClassName?: string;
  minSearchLength?: number;
}

export function SearchableDropdown({
  placeholder = "Select an option...",
  options = [],
  value,
  onValueChange,
  onSearch,
  isLoading = false,
  disabled = false,
  clearable = true,
  noOptionsText = "No options found",
  loadingText = "Loading...",
  searchPlaceholder = "Search...",
  className,
  popoverClassName,
  minSearchLength = 1,
}: SearchableDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  // Debounce search query
  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  // Trigger search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.length >= minSearchLength && onSearch) {
      onSearch(debouncedQuery);
    }
  }, [debouncedQuery, onSearch, minSearchLength]);

  // Focus search input when popover opens
  useEffect(() => {
    if (open && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [open]);

  const selectedOption = options.find((option) => option.value === value);

  const handleSelect = useCallback(
    (optionValue: string) => {
      onValueChange(optionValue);
      setOpen(false);
      setSearchQuery("");
    },
    [onValueChange]
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onValueChange("");
      setSearchQuery("");
    },
    [onValueChange]
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
    },
    []
  );

  // Filter options locally if no external search is provided
  const filteredOptions = React.useMemo(() => {
    if (onSearch) {
      // External search handles filtering
      return options;
    }

    if (!searchQuery) {
      return options;
    }

    return options.filter((option) =>
      option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (option.subtitle && option.subtitle.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [options, searchQuery, onSearch]);

  const showResults = !onSearch || debouncedQuery.length >= minSearchLength || debouncedQuery === "";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between font-normal",
            !selectedOption && "text-muted-foreground",
            className
          )}
          disabled={disabled}
        >
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <div className="flex items-center space-x-1">
            {clearable && selectedOption && (
              <X
                className="h-4 w-4 opacity-50 hover:opacity-100"
                onClick={handleClear}
              />
            )}
            <ChevronDown className="h-4 w-4 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn("w-full p-0", popoverClassName)}
        style={{ width: "var(--radix-popover-trigger-width)" }}
      >
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 opacity-50" />
          <Input
            ref={searchInputRef}
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={handleSearchChange}
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <div className="max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              <span className="text-sm text-muted-foreground">{loadingText}</span>
            </div>
          ) : showResults && filteredOptions.length > 0 ? (
            <div className="py-2">
              {filteredOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => !option.isDisabled && handleSelect(option.value)}
                  className={cn(
                    "w-full px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none",
                    option.isDisabled && "opacity-50 cursor-not-allowed hover:bg-transparent",
                    value === option.value && "bg-accent text-accent-foreground"
                  )}
                  disabled={option.isDisabled}
                >
                  <div className="space-y-1">
                    <div className="font-medium">{option.label}</div>
                    {option.subtitle && (
                      <div className="text-xs text-muted-foreground">
                        {option.subtitle}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : showResults ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              {noOptionsText}
            </div>
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Type at least {minSearchLength} character{minSearchLength !== 1 ? 's' : ''} to search
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}