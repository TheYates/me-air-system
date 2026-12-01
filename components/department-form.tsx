"use client";

import type React from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Users, Package, Mail, X, Loader2 } from "lucide-react";

export type DepartmentFormProps = {
  form: any;
  isEdit?: boolean;
  isSubmitting: boolean;
  subUnits: string[];
  subUnitInput: string;
  onSubUnitInputChange: (v: string) => void;
  onSubUnitKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onRemoveSubUnit: (index: number) => void;
  onSubmit: (e?: React.BaseSyntheticEvent) => void;
  onCancel: () => void;
};

// Module-level identity so inputs never remount when parent state changes.
// Previously DepartmentForm was defined inside the page component, so every
// parent re-render (e.g. typing in sub-unit input) recreated the component
// type and React unmounted/remounted all inputs, losing focus.
export function DepartmentForm({
  form,
  isEdit = false,
  isSubmitting,
  subUnits,
  subUnitInput,
  onSubUnitInputChange,
  onSubUnitKeyDown,
  onRemoveSubUnit,
  onSubmit,
  onCancel,
}: DepartmentFormProps) {
  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Basic Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department Name *</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., Manufacturing" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="manager"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department Manager *</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., John Smith" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Describe the department's purpose and responsibilities (optional)"
                    className="min-h-[80px]"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b">
            <Mail className="h-5 w-5 text-green-600" />
            <h3 className="text-lg font-semibold">Contact Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="department@company.com (optional)"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="+1 (555) 123-4567" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b">
            <Package className="h-5 w-5 text-orange-600" />
            <h3 className="text-lg font-semibold">Sub-units</h3>
          </div>

          <div className="space-y-3">
            <Input
              placeholder="Type a sub-unit name and press Enter or comma to add"
              onKeyDown={onSubUnitKeyDown}
              value={subUnitInput}
              onChange={(e) => onSubUnitInputChange(e.target.value)}
            />

            {subUnits.length === 0 ? (
              <p className="text-sm text-gray-500 italic">
                No sub-units added yet
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {subUnits.map((unit, index) => (
                  <div
                    key={index}
                    className="bg-blue-50 border border-blue-200 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center space-x-2"
                  >
                    <span>{unit}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveSubUnit(index)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              Add specific areas or rooms within this department
            </p>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-6 border-t">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? "Update Department" : "Create Department"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
