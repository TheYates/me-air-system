import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002/api";

type EditAuthHandler = () => Promise<boolean>;

let editAuthHandler: EditAuthHandler | null = null;

export function setEditAuthHandler(handler: EditAuthHandler | null) {
  editAuthHandler = handler;
}

// Configure axios with base URL
const axiosInstance = axios.create({
  baseURL: API_URL,
});

// Helper function to create search params
function createSearchParams(params?: Record<string, any>): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) searchParams.append(key, value.toString());
  });
  return searchParams.toString();
}

const MUTATION_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

async function fetchWithAuth<T = any>(
  url: string,
  options?: RequestInit,
  allowRetry = true
): Promise<{ response: Response; data: T | null }> {
  const method = (options?.method || "GET").toUpperCase();
  const response = await fetch(`${API_URL}${url}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (response.status === 204) {
    return { response, data: {} as T };
  }

  const data = await response.json().catch(() => null);

  if (
    response.status === 401 &&
    allowRetry &&
    MUTATION_METHODS.has(method) &&
    editAuthHandler
  ) {
    const unlocked = await editAuthHandler();
    if (unlocked) {
      return fetchWithAuth<T>(url, options, false);
    }
  }

  return { response, data };
}

// Generic fetch function
export async function fetchApi<T = any>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const { response, data } = await fetchWithAuth<T>(url, options);

  if (!response.ok) {
    const err = (data as { error?: string; details?: string } | null) || null;
    throw new Error(
      [err?.error, err?.details].filter(Boolean).join(": ") || "API Error"
    );
  }

  return (data ?? {}) as T;
}

export const api = {
  dashboard: {
    getStats: () => fetchApi("/dashboard/stats"),
  },

  departments: {
    list: (filters?: { search?: string }) => {
      const params = new URLSearchParams();
      if (filters?.search) {
        params.append("search", filters.search);
      }
      return fetchApi(`/departments?${params.toString()}`);
    },
    create: (data: any) =>
      fetchApi("/departments", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: number, data: any) =>
      fetchApi(`/departments/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      fetchApi(`/departments/${id}`, {
        method: "DELETE",
      }),
    getById: (id: number) => fetchApi(`/departments/${id}`),
  },

  equipment: {
    list: (filters?: any) => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.append(key, value.toString());
        });
      }

      return fetchApi(`/equipment?${params.toString()}`);
    },
    create: async (data: FormData) => {
      // Convert FormData to JSON object
      const jsonData: Record<string, any> = {};

      // Helper function to convert snake_case to camelCase
      const snakeToCamel = (str: string) => {
        return str.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
      };

      data.forEach((value, key) => {
        // Convert snake_case to camelCase
        const camelKey = snakeToCamel(key);

        // Handle special cases
        if (camelKey === "serviceTypes") {
          try {
            jsonData[camelKey] = JSON.parse(value as string);
          } catch {
            jsonData[camelKey] = value;
          }
        } else if (camelKey === "hasServiceContract") {
          jsonData[camelKey] = value === "true" ? 1 : 0;
        } else if (value === "true" || value === "false") {
          jsonData[camelKey] = value === "true";
        } else if (!isNaN(Number(value)) && value !== "") {
          // Convert numeric strings to numbers
          jsonData[camelKey] = Number(value);
        } else {
          jsonData[camelKey] = value;
        }
      });

      const { response, data: result } = await fetchWithAuth("/equipment", {
        method: "POST",
        body: JSON.stringify(jsonData),
      });
      if (!response.ok) {
        throw new Error(
          (result as { error?: string } | null)?.error ||
            "Failed to create equipment"
        );
      }
      return result;
    },
    update: async (id: number, data: FormData) => {
      // Convert FormData to JSON object
      const jsonData: Record<string, any> = {};

      // Helper function to convert snake_case to camelCase
      const snakeToCamel = (str: string) => {
        return str.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
      };

      data.forEach((value, key) => {
        // Convert snake_case to camelCase
        const camelKey = snakeToCamel(key);

        // Handle special cases
        if (camelKey === "serviceTypes") {
          try {
            jsonData[camelKey] = JSON.parse(value as string);
          } catch {
            jsonData[camelKey] = value;
          }
        } else if (camelKey === "hasServiceContract") {
          jsonData[camelKey] = value === "true" ? 1 : 0;
        } else if (value === "true" || value === "false") {
          jsonData[camelKey] = value === "true";
        } else if (!isNaN(Number(value)) && value !== "") {
          // Convert numeric strings to numbers
          jsonData[camelKey] = Number(value);
        } else {
          jsonData[camelKey] = value;
        }
      });

      const { response, data: result } = await fetchWithAuth(`/equipment/${id}`, {
        method: "PUT",
        body: JSON.stringify(jsonData),
      });
      if (!response.ok) {
        throw new Error(
          (result as { error?: string } | null)?.error ||
            "Failed to update equipment"
        );
      }
      return result;
    },
    delete: async (id: number) => {
      const { response, data: result } = await fetchWithAuth(`/equipment/${id}`, {
        method: "DELETE",
      });
      if (response.status === 404) {
        return { success: true, alreadyDeleted: true };
      }
      if (!response.ok) {
        throw new Error(
          (result as { error?: string } | null)?.error ||
            "Failed to delete equipment"
        );
      }
      return result ?? { success: true };
    },
    updateStatus: (id: number, status: string) =>
      fetchApi(`/equipment/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    getById: (id: number) => fetchApi(`/equipment/${id}`),
    bulkAssignDepartment: (departmentId: number, equipmentIds?: number[]) =>
      fetchApi(`/equipment/bulk-assign-department`, {
        method: "POST",
        body: JSON.stringify({ departmentId, equipmentIds }),
      }),
    getSpecifications: (id: number) =>
      fetchApi(`/equipment/${id}/specifications`),
    saveSpecifications: (id: number, specifications: any[]) =>
      fetchApi(`/equipment/${id}/specifications`, {
        method: "POST",
        body: JSON.stringify({ specifications }),
      }),
  },

  maintenance: {
    list: (filters?: {
      month?: string;
      department?: string;
      status?: string;
      type?: string;
      page?: number;
      limit?: number;
    }) => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.append(key, value.toString());
        });
      }
      return fetchApi(`/maintenance?${params.toString()}`);
    },

    getById: (id: number) => fetchApi(`/maintenance/${id}`),

    create: (data: any) =>
      fetchApi("/maintenance", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: number, data: any) =>
      fetchApi(`/maintenance/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (id: number) =>
      fetchApi(`/maintenance/${id}`, {
        method: "DELETE",
      }),

    listByEquipment: (equipmentId: number) =>
      fetchApi(`/maintenance/equipment/${equipmentId}`),

    listHistory: () => fetchApi("/maintenance/history"),

    listRequests: () => fetchApi("/maintenance/requests"),

    upcoming: () => fetchApi("/maintenance?upcoming=true"),

    test: () => fetchApi("/maintenance/test"),

    listNotes: (maintenanceId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/notes`),

    createNote: (maintenanceId: number, data: { note: string; createdBy?: string }) =>
      fetchApi(`/maintenance/${maintenanceId}/notes`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    listParts: (maintenanceId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/parts`),

    createPart: (
      maintenanceId: number,
      data: {
        partName: string;
        partNumber?: string;
        quantity?: number;
        cost?: number;
        supplier?: string;
      }
    ) =>
      fetchApi(`/maintenance/${maintenanceId}/parts`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    listPhotos: (maintenanceId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/photos`),
  },

  maintenanceRequests: {
    list: (filters?: {
      status?: string;
      priority?: string;
      equipmentId?: number;
      page?: number;
      limit?: number;
    }) => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null)
            params.append(key, value.toString());
        });
      }
      return fetchApi(`/maintenance-requests?${params.toString()}`);
    },

    getById: (id: number) => fetchApi(`/maintenance-requests/${id}`),

    create: (data: any) =>
      fetchApi("/maintenance-requests", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: number, data: any) =>
      fetchApi(`/maintenance-requests/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (id: number) =>
      fetchApi(`/maintenance-requests/${id}`, {
        method: "DELETE",
      }),

    updateStatus: (id: number, status: string, assignedTo?: string) =>
      fetchApi(`/maintenance-requests/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status, assignedTo }),
      }),
  },

  maintenanceChecklist: {
    list: (maintenanceId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist`),

    getById: (maintenanceId: number, itemId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist/${itemId}`),

    create: (maintenanceId: number, data: any) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (maintenanceId: number, itemId: number, data: any) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist/${itemId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (maintenanceId: number, itemId: number) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist/${itemId}`, {
        method: "DELETE",
      }),

    toggleComplete: (
      maintenanceId: number,
      itemId: number,
      isCompleted: boolean
    ) =>
      fetchApi(`/maintenance/${maintenanceId}/checklist/${itemId}`, {
        method: "PUT",
        body: JSON.stringify({ isCompleted: isCompleted ? 1 : 0 }),
      }),
  },

  maintenanceTypes: {
    list: () => fetchApi("/maintenance-types"),

    create: (data: any) =>
      fetchApi("/maintenance-types", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: string, data: any) =>
      fetchApi(`/maintenance-types/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (id: string) =>
      fetchApi(`/maintenance-types/${id}`, {
        method: "DELETE",
      }),
  },

  reports: {
    preview: (
      reportType: string,
      params?: Record<string, any>
    ): Promise<any> => {
      switch (reportType) {
        case "equipment-inventory":
          return fetchApi("/reports/equipment-inventory/preview");
        case "maintenance-history":
          return fetchApi(
            `/reports/maintenance-history/preview?${createSearchParams(params)}`
          );
        case "department-summary":
          return fetchApi("/reports/department-summary/preview");
        case "warranty-status":
          return fetchApi(
            `/reports/warranty-status/preview?${createSearchParams(params)}`
          );
        case "activities-log":
          return fetchApi(
            `/reports/activities-log/preview?${createSearchParams(params)}`
          );
        case "status-analysis":
          return fetchApi("/reports/status-analysis/preview");
        default:
          throw new Error("Invalid report type");
      }
    },
  },
};
