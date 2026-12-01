"use client";

import type React from "react";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import {
  Users,
  Package,
  Wrench,
  Phone,
  Mail,
  Edit,
  Eye,
  Plus,
  X,
  Trash2,
  Loader2,
  Search,
  LayoutGrid,
  List,
} from "lucide-react";

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Department } from "@/types/department";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { DepartmentForm as DepartmentFormFields } from "@/components/department-form";

const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name must be at least 2 characters"),
  manager: z.string().trim().min(2, "Manager name must be at least 2 characters"),
  email: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (v) => v === "" || v === undefined || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Please enter a valid email address"
    ),
  phone: z.string().trim().optional().default(""),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be less than 1000 characters")
    .optional()
    .default(""),
});

type DepartmentFormData = z.input<typeof departmentSchema>;

// Helper to format currency
const formatCurrency = (value: number | null | undefined) => {
  if (!value) return "GHS 0";
  return `GHS ${value.toLocaleString()}`;
};

export default function DepartmentsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [subUnits, setSubUnits] = useState<string[]>([]);
  const [subUnitInput, setSubUnitInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSubUnit, setSelectedSubUnit] = useState<any>(null);
  const [isSubUnitEquipmentDialogOpen, setIsSubUnitEquipmentDialogOpen] =
    useState(false);
  const [subUnitEquipmentSearch, setSubUnitEquipmentSearch] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // Fetch departments from backend
  const { data: departmentData = [], isLoading } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: () => api.departments.list(),
  });

  // Fetch equipment for sub-unit dialogs
  const { data: equipmentResponse } = useQuery({
    queryKey: ["equipment-list"],
    queryFn: () => api.equipment.list({ limit: 2000 }),
  });

  const allEquipment = equipmentResponse?.data || [];

  const form = useForm<DepartmentFormData>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: "",
      manager: "",
      email: "",
      phone: "",
      description: "",
    },
  });

  const handleSubUnitInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const value = subUnitInput.trim();
      if (value && !subUnits.includes(value)) {
        setSubUnits([...subUnits, value]);
        setSubUnitInput("");
      }
    }
  };

  const removeSubUnit = (index: number) => {
    setSubUnits(subUnits.filter((_, i) => i !== index));
  };

  const queryClient = useQueryClient();

  const normalizeSubUnits = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    return (value as any[])
      .map((unit) =>
        typeof unit === "string" ? unit : unit?.name ?? unit?.label ?? ""
      )
      .map((s: string) => s.trim())
      .filter(Boolean);
  };

  const onSubmit = async (data: DepartmentFormData, isEdit = false) => {
    setIsSubmitting(true);
    try {
      const payload = {
        name: data.name.trim(),
        manager: data.manager.trim(),
        email: data.email?.trim() || undefined,
        phone: data.phone?.trim() || undefined,
        description: data.description?.trim() || undefined,
        subUnits,
      };
      if (isEdit && selectedDepartment?.id) {
        await api.departments.update(selectedDepartment.id, payload);
        toast.success("Department updated successfully");
      } else {
        await api.departments.create(payload);
        toast.success("Department created successfully");
      }
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      setIsAddDialogOpen(false);
      setIsEditDialogOpen(false);
      setSelectedDepartment(null);
      form.reset();
      setSubUnits([]);
    } catch (error) {
      console.error("Department save failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save department"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditDialog = (department: any) => {
    setSelectedDepartment(department);
    form.reset({
      name: department.name ?? "",
      manager: department.manager ?? "",
      email: department.email ?? "",
      phone: department.phone ?? "",
      description: department.description ?? "",
    });
    setSubUnits(normalizeSubUnits(department.sub_units ?? department.subUnits));
    setIsEditDialogOpen(true);
  };

  const handleAddOpenChange = (open: boolean) => {
    if (open) {
      setSelectedDepartment(null);
      form.reset({ name: "", manager: "", email: "", phone: "", description: "" });
      setSubUnits([]);
      setSubUnitInput("");
    }
    setIsAddDialogOpen(open);
  };

  const handleCancel = () => {
    setIsAddDialogOpen(false);
    setIsEditDialogOpen(false);
    setSelectedDepartment(null);
    form.reset();
    setSubUnits([]);
    setSubUnitInput("");
  };

  const [departmentToDelete, setDepartmentToDelete] = useState<Department | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = (department: Department) => {
    setDepartmentToDelete(department);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!departmentToDelete) return;
    setIsDeleting(true);
    try {
      await api.departments.delete(departmentToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department deleted successfully");
      setIsDeleteDialogOpen(false);
      setDepartmentToDelete(null);
    } catch (error) {
      console.error("Department delete failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to delete department"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const formProps = {
    form,
    isSubmitting,
    subUnits,
    subUnitInput,
    onSubUnitInputChange: setSubUnitInput,
    onSubUnitKeyDown: handleSubUnitInput,
    onRemoveSubUnit: removeSubUnit,
    onCancel: handleCancel,
  };

  const filteredDepartments = departmentData.filter(
    (dept) =>
      dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (dept.manager?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <DepartmentsSkeleton />;
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-auto px-6 pt-4 pb-6">
          {/* Header */}
          <div className="flex items-center justify-end mb-4 space-x-2">
            {/* View Toggle */}
            <div className="flex items-center border rounded-lg p-1">
              <Button
                variant={viewMode === "card" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("card")}
                className="h-8 px-3"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-8 px-3"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={handleAddOpenChange}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Department
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Department</DialogTitle>
                </DialogHeader>
                <DepartmentFormFields {...formProps} onSubmit={form.handleSubmit((d: DepartmentFormData) => onSubmit(d, false))} />
              </DialogContent>
            </Dialog>
          </div>

          {/* Search */}
          <Card className="mb-4">
            <CardContent className="pt-4">
              <div className="relative max-w-md">
                <Input
                  placeholder="Search departments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-4"
                />
              </div>
            </CardContent>
          </Card>

          {/* Department Grid View */}
          {viewMode === "card" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredDepartments.map((department) => {
                // Get equipment for this department
                const deptEquipment = allEquipment.filter(
                  (eq: any) => eq.department_id === department.id
                );

                // Use sub_units from department data (parsed from JSON)
                const subUnits = department.sub_units || [];

                // Sort sub-units: prioritize ones with equipment
                const sortedSubUnits = [...subUnits].sort((a, b) => {
                  const countA = deptEquipment.filter(
                    (eq: any) => eq.sub_unit === a
                  ).length;
                  const countB = deptEquipment.filter(
                    (eq: any) => eq.sub_unit === b
                  ).length;
                  return countB - countA; // Descending order
                });

                return (
                  <Card
                    key={department.id}
                    className="hover:shadow-lg transition-shadow"
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">
                        {department.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Manager Info */}
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-sm">
                          <Users className="h-3 w-3 text-gray-500 dark:text-white" />
                          <span className="font-medium truncate">
                            {department.manager}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-300">
                          <Mail className="h-3 w-3" />
                          <span className="truncate">{department.email}</span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                        <div className="text-center">
                          <div className="flex items-center justify-center mb-0.5">
                            <Package className="h-3 w-3 text-blue-500" />
                          </div>
                          <div className="text-base font-bold">
                            {department.equipment_count || 0}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            Equipment
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center justify-center mb-0.5">
                            <Wrench className="h-3 w-3 text-yellow-500" />
                          </div>
                          <div className="text-base font-bold">
                            {department.maintenance_count || 0}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            Maintenance
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center justify-center mb-0.5">
                            <Users className="h-3 w-3 text-purple-500" />
                          </div>
                          <div className="text-base font-bold">
                            {subUnits.length}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            Sub-units
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex space-x-1 pt-2">
                        <Link
                          href={`/departments/${department.id}`}
                          className="flex-1"
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full bg-transparent text-xs"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                        </Link>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs"
                          onClick={() => openEditDialog(department)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Delete department"
                          onClick={() => handleDeleteClick(department)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Department Table View */}
          {viewMode === "table" && (
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Manager</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Equipment</TableHead>
                      <TableHead>Active Tasks</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Sub-units</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDepartments.length > 0 ? (
                      filteredDepartments.map((department, index) => {
                        // Get equipment for this department
                        const deptEquipment = allEquipment.filter(
                          (eq: any) => eq.department_id === department.id
                        );

                        // Use sub_units from department data (parsed from JSON)
                        const subUnits = department.sub_units || [];

                        // Sort sub-units: prioritize ones with equipment
                        const sortedSubUnits = [...subUnits].sort((a, b) => {
                          const countA = deptEquipment.filter(
                            (eq: any) => eq.sub_unit === a
                          ).length;
                          const countB = deptEquipment.filter(
                            (eq: any) => eq.sub_unit === b
                          ).length;
                          return countB - countA; // Descending order
                        });

                        return (
                          <TableRow key={department.id}>
                            <TableCell className="font-medium">
                              {index + 1}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">
                                {department.name}
                              </div>
                            </TableCell>
                            <TableCell>{department.manager}</TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="text-sm">
                                  {department.email}
                                </div>
                                {department.phone && (
                                  <div className="text-xs text-gray-500">
                                    {department.phone}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {department.equipment_count || 0}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {department.maintenance_count || 0}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {formatCurrency(department.total_value)}
                            </TableCell>
                            <TableCell>
                              {sortedSubUnits.length > 0 ? (
                                <div className="space-y-0.5">
                                  {sortedSubUnits
                                    .slice(0, 2)
                                    .map((subUnit, idx) => {
                                      const subUnitCount = deptEquipment.filter(
                                        (eq: any) => eq.sub_unit === subUnit
                                      ).length;
                                      return (
                                        <div
                                          key={idx}
                                          className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer hover:text-blue-600 flex justify-between items-center gap-2"
                                          onClick={() => {
                                            setSelectedDepartment(department);
                                            setIsSubUnitEquipmentDialogOpen(
                                              true
                                            );
                                          }}
                                        >
                                          <span>{subUnit}</span>
                                          {/* <span className="text-xs text-gray-500">
                                            {subUnitCount}
                                          </span> */}
                                        </div>
                                      );
                                    })}
                                  {sortedSubUnits.length > 2 && (
                                    <div
                                      className="text-xs text-gray-500 cursor-pointer hover:text-blue-600"
                                      onClick={() => {
                                        setSelectedDepartment(department);
                                        setIsSubUnitEquipmentDialogOpen(true);
                                      }}
                                    >
                                      +{sortedSubUnits.length - 2} more
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-gray-500">
                                  None
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-1">
                                <Link href={`/departments/${department.id}`}>
                                  <Button variant="ghost" size="sm">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditDialog(department)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  title="Delete department"
                                  onClick={() => handleDeleteClick(department)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={9}
                          className="text-center py-10 text-gray-500"
                        >
                          {searchTerm
                            ? "No departments found"
                            : "No departments available"}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit Department - {selectedDepartment?.name}
            </DialogTitle>
          </DialogHeader>
          <DepartmentFormFields {...formProps} isEdit onSubmit={form.handleSubmit((d: DepartmentFormData) => onSubmit(d, true))} />
        </DialogContent>
      </Dialog>

      {/* SubUnit Equipment Dialog */}
      <Dialog
        open={isSubUnitEquipmentDialogOpen}
        onOpenChange={(open) => {
          setIsSubUnitEquipmentDialogOpen(open);
          if (!open) setSubUnitEquipmentSearch("");
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              Equipment in Department: {selectedDepartment?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search equipment..."
                value={subUnitEquipmentSearch}
                onChange={(e) => setSubUnitEquipmentSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Equipment Table */}
            <div className="border rounded-lg overflow-hidden max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const equipment = allEquipment.filter(
                      (eq: any) => eq.department_id === selectedDepartment?.id
                    );
                    const filtered = equipment.filter((eq: any) =>
                      subUnitEquipmentSearch
                        ? eq.name
                            .toLowerCase()
                            .includes(subUnitEquipmentSearch.toLowerCase()) ||
                          eq.id.toString().includes(subUnitEquipmentSearch)
                        : true
                    );

                    if (filtered.length === 0) {
                      return (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="text-center py-8 text-gray-500"
                          >
                            {subUnitEquipmentSearch
                              ? "No equipment found"
                              : "No equipment in this department"}
                          </TableCell>
                        </TableRow>
                      );
                    }

                    return filtered.map((eq: any) => (
                      <TableRow key={eq.id}>
                        <TableCell className="font-medium">{eq.name}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              eq.status === "operational"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }
                          >
                            {eq.status || "Unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatCurrency(eq.purchase_cost)}
                        </TableCell>
                        <TableCell>
                          <Link href={`/equipment/${eq.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ));
                  })()}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete department</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {departmentToDelete ? departmentToDelete.name : "this department"}?{" "}
              {(departmentToDelete?.equipment_count || 0) > 0
                ? "Equipment in this department will be unassigned. "
                : null}
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


function DepartmentsSkeleton() {
  return (
    <div className="flex-1 space-y-4 overflow-auto px-6 pt-4 pb-6">
          <div className="flex items-center justify-end mb-4">
            <Skeleton className="h-10 w-48" />
          </div>
          <Card className="mb-4">
            <CardContent className="pt-4">
              <Skeleton className="h-10 w-full max-w-md" />
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
   
  );
}
