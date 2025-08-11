import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Calendar } from 'lucide-react';

interface AccordionItem {
  id: string;
  title: string;
  date: string;
  category?: string;
  author: string;
  content: React.ReactNode;
  badges?: Array<{
    label: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className?: string;
  }>;
}

interface AccordionCardProps {
  items: AccordionItem[];
  defaultOpen?: string[];
  className?: string;
}

export function AccordionCard({ items, defaultOpen = [], className = '' }: AccordionCardProps) {
  const [openItems, setOpenItems] = useState<string[]>(
    defaultOpen.length > 0 ? defaultOpen : items.length > 0 ? [items[0].id] : []
  );

  const toggleItem = (itemId: string) => {
    setOpenItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((item, index) => {
        const isOpen = openItems.includes(item.id);
        
        return (
          <div key={item.id} className="border rounded-lg overflow-hidden bg-white shadow-sm">
            <button
              onClick={() => toggleItem(item.id)}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-gray-900">{item.title}</span>
                </div>
                {item.category && (
                  <Badge variant="outline" className="text-xs capitalize">
                    {item.category.replace('-', ' ')}
                  </Badge>
                )}
                <span className="text-sm text-gray-600">by {item.author}</span>
              </div>
              <div className="flex items-center space-x-2">
                {index === 0 && (
                  <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                    Latest
                  </Badge>
                )}
                {item.badges?.map((badge, idx) => (
                  <Badge 
                    key={idx}
                    variant={badge.variant}
                    className={`text-xs ${badge.className || ''}`}
                  >
                    {badge.label}
                  </Badge>
                ))}
                <div className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                  <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </button>
            
            {isOpen && (
              <div className="p-4 bg-white border-t">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}