// src/app/register/page.tsx
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { RegistrationForm } from "@/components/registration-form";
import { sendRegistrationPendingEmail, notifyAdminNewRegistration } from "@/lib/email";

export const metadata: Metadata = {
  title: "Student Registration | OptiQueue",
};

export const dynamic = "force-dynamic";

async function registerAction(formData: FormData) {
  "use server";

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const birthday = formData.get("birthday") as string;
  const aid = formData.get("aid") as string;

  if (!name || !email || !username || !password || !birthday || !aid) {
    return { error: "All fields are required" };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long" };
  }

  try {
    // Parse birthday as date-only (ignore time)
    const birthdayDate = new Date(birthday + "T00:00:00.000Z");

    // 🔍 Validate against StudentList
    const studentInList = await prisma.studentList.findFirst({
      where: {
        fullName: {
          equals: name.trim(),
          mode: "insensitive",
        },
        // match the whole day regardless of stored time
        birthday: {
          gte: new Date(birthday + "T00:00:00.000Z"),
          lt: new Date(birthday + "T23:59:59.999Z"),
        },
        aid: {
          equals: aid.trim(),
          mode: "insensitive",
        },
        status: "active",
      },
    });

    if (!studentInList) {
      return {
        error: "not_in_list",
        message:
          "This student is not in the Student List. Please make sure your Full Name, Birthday, and Student ID Number are correct and match the school records.",
      };
    }

    // Username already in approved users?
    const existingUsername = await prisma.user.findFirst({
      where: { Username: username },
    });
    if (existingUsername) {
      return {
        error: "Username already exists. Please choose a different username.",
      };
    }

    // Email already in approved users?
    const existingEmail = await prisma.user.findFirst({
      where: { Email: email },
    });
    if (existingEmail) {
      return {
        error:
          "Email already registered. Please use a different email or sign in.",
      };
    }

    // AID already pending?
    const existingAID = await prisma.pendingUser.findFirst({
      where: { aid: aid.trim() },
    });
    if (existingAID) {
      return {
        error: "This Student ID is already registered or pending approval.",
      };
    }

    // Username already pending?
    const pendingUsername = await prisma.pendingUser.findFirst({
      where: { username },
    });
    if (pendingUsername) {
      return {
        error: "A registration with this username is already pending approval.",
      };
    }

    // Email already pending?
    const pendingEmail = await prisma.pendingUser.findFirst({
      where: { email },
    });
    if (pendingEmail) {
      return {
        error: "A registration with this email is already pending approval.",
      };
    }

    const hashed = await bcrypt.hash(password, 10);

    await prisma.pendingUser.create({
      data: {
        name,
        email,
        username,
        password: hashed,
        birthday: birthdayDate,
        aid: aid.trim(),
        status: "pending",
      },
    });

    await sendRegistrationPendingEmail(email, name);
    await notifyAdminNewRegistration(name, email);

    revalidatePath("/");
    return { success: true, pending: true };
  } catch (error) {
    console.error("Registration error:", error);
    return {
      error: "An error occurred during registration. Please try again.",
    };
  }
}