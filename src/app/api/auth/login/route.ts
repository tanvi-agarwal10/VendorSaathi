import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import {
  loginSchema,
  parseBody,
  formatZodError,
} from "@/lib/schemas/userSchema";

const JWT_SECRET = process.env.JWT_SECRET as string;

export async function POST(req: Request) {
  try {
    if (!JWT_SECRET) {
      console.error("JWT_SECRET is not defined in environment variables");
      return NextResponse.json(
        { success: false, message: "Server configuration error" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const parsed = parseBody(loginSchema, body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, ...formatZodError(parsed.error) },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Use 401 for both "not found" and "wrong password" so we don't leak whether the email exists
    if (!user)
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );

    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid)
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );

    const token = jwt.sign(
      { user_id: user.user_id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    return NextResponse.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        user_id: user.user_id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, message: "Login failed" },
      { status: 500 }
    );
  }
}
