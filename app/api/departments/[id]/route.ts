import { NextResponse } from "next/server";
import { db } from "@/db";
import { departments, equipment, activities } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const departmentId = parseInt(id);

    const result = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId));

    if (result.length === 0) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    // Get equipment count for this department
    const equipmentCount = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(equipment)
      .where(eq(equipment.departmentId, departmentId));

    return NextResponse.json({
      ...result[0],
      equipmentCount: Number(equipmentCount[0]?.count || 0),
    });
  } catch (error) {
    console.error("Error fetching department:", error);
    return NextResponse.json(
      { error: "Failed to fetch department" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const departmentId = parseInt(id);
    const body = await request.json();

    const result = await db
      .update(departments)
      .set({
        name: body.name,
        manager: body.manager,
        email: body.email,
        phone: body.phone,
        description: body.description,
        subUnits: body.subUnits ?? body.sub_units,
        budget: body.budget,
        employees: body.employees,
        updatedAt: new Date(),
      })
      .where(eq(departments.id, departmentId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Error updating department:", error);
    return NextResponse.json(
      { error: "Failed to update department" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const departmentId = parseInt(id);
    if (!Number.isInteger(departmentId)) {
      return NextResponse.json(
        { error: "Invalid department ID" },
        { status: 400 }
      );
    }
    // Unassign equipment & activities so delete leaves no orphans
    await db
      .update(equipment)
      .set({ departmentId: null })
      .where(eq(equipment.departmentId, departmentId));
    await db
      .update(activities)
      .set({ departmentId: null })
      .where(eq(activities.departmentId, departmentId));
    const result = await db
      .delete(departments)
      .where(eq(departments.id, departmentId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting department:", error);
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to delete department", details },
      { status: 500 }
    );
  }
}

