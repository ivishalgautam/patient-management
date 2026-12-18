"use client";

import React, { useState } from "react";
import { P } from "@/components/ui/typography";
import { Label } from "@radix-ui/react-label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import axios from "axios";
import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CommandMenu from "@/components/command-menu";

export default function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    control,
  } = useForm();

  async function loginUser(credentials) {
    setLoading(true);
    try {
      // Route handler sets httpOnly session cookies; only the user profile
      // (no tokens) is kept client-side for navigation.
      const { data: response } = await axios.post("/api/login", credentials);
      localStorage.setItem("user", JSON.stringify(response.user_data));
      if (response.user_data.role === "staff") {
        router.push("/clinic-patients");
      } else {
        router.push("/dashboard");
      }
      toast.success("Logged in.");
      return response.data;
    } catch (error) {
      // console.log(error);
      toast.error(
        error?.response?.data?.message ??
          error?.message ??
          "error while login!",
      );
    } finally {
      setLoading(false);
    }
  }

  const onSubmit = async (data) => {
    const payload = {
      username: String(data.username).trim(),
      password: String(data.password).trim(),
      role: String(data.role).trim(),
    };

    await loginUser(payload);
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full">
      <div className="flex items-center justify-start">
        <div className="w-full space-y-4">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Sign in to your practice dashboard.
            </p>
          </div>

          <div>
            <Label>Role</Label>
            <Controller
              control={control}
              name="role"
              rules={{ required: "required*" }}
              render={({ field }) => (
                <CommandMenu
                  data={[
                    { value: "admin", label: "Admin" },
                    { value: "doctor", label: "Doctor" },
                    { value: "staff", label: "Staff" },
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select a role"
                  clearable={false}
                />
              )}
            />
            {errors.role && (
              <span className="text-sm text-red-500">
                {errors.role.message}
              </span>
            )}
          </div>
          {/* username */}
          <div>
            <Label>Username</Label>
            <Input
              type="text"
              {...register("username", {
                required: "required",
              })}
              placeholder="Enter Your Username"
              className="mt-1.5 h-11"
            />
            {errors.username && (
              <span className="text-sm text-red-500">
                {errors.username.message}
              </span>
            )}
          </div>

          {/* password */}
          <div>
            <Label>Password</Label>
            <div className="relative mt-1.5">
              <Input
                type={showPassword ? "text" : "password"}
                {...register("password", {
                  required: "required",
                })}
                placeholder="Enter your password"
                className="h-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md outline-none focus-visible:ring-2"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <span className="text-sm text-red-500">
                {errors.password.message}
              </span>
            )}
          </div>

          <div className="mt-6! text-end">
            <Button className="h-11 w-full">
              {loading && (
                <span className="mr-3 h-5 w-5 animate-spin rounded-full border-4 border-white/30 border-t-white"></span>
              )}
              LOGIN
            </Button>
          </div>

          {/* <div className="translate-y-4">
            <P className={"text-center text-sm font-medium tracking-wide"}>
              Do not have an account?{" "}
              <Link href={"/register"} className="text-primary">
                Create one
              </Link>
            </P>
          </div> */}
        </div>
      </div>
    </form>
  );
}
