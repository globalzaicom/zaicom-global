"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Pencil, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export interface HoverEffectItem {
  id?: string;
  title: string;
  description: string;
  link: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit?: (item: HoverEffectItem) => void;
  onDelete?: (item: HoverEffectItem) => void;
}

interface HoverEffectProps {
  items: HoverEffectItem[];
  className?: string;
  /** Optional grid-level defaults; item-level flags take precedence */
  defaultCanEdit?: boolean;
  defaultCanDelete?: boolean;
  onEditItem?: (item: HoverEffectItem) => void;
  onDeleteItem?: (item: HoverEffectItem) => void;
}

export const HoverEffect = ({
  items,
  className,
  defaultCanEdit = false,
  defaultCanDelete = false,
  onEditItem,
  onDeleteItem,
}: HoverEffectProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <TooltipProvider>
      <div
        className={cn(
          "grid grid-cols-1 gap-2 py-4 sm:grid-cols-2 lg:grid-cols-3",
          className
        )}
      >
        {items.map((item, idx) => {
          const isHovered = hoveredIndex === idx;
          const editHandler = item.onEdit ?? onEditItem;
          const deleteHandler = item.onDelete ?? onDeleteItem;

          const canEdit = (item.canEdit ?? defaultCanEdit) && Boolean(editHandler);
          const canDelete =
            (item.canDelete ?? defaultCanDelete) && Boolean(deleteHandler);
          const hasActions = canEdit || canDelete;

          return (
            <div
              key={`${item.link}-${item.id ?? idx}`}
              className="group relative block h-full w-full rounded-3xl p-2"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <AnimatePresence>
                {isHovered && (
                  <motion.span
                    className="pointer-events-none absolute inset-0 block h-full w-full rounded-3xl bg-muted/90 dark:bg-slate-800/75"
                    layoutId="hoverBackground"
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      transition: { duration: 0.16, ease: "easeOut" },
                    }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.14, delay: 0.12, ease: "easeIn" },
                    }}
                  />
                )}
              </AnimatePresence>

              <Card className="relative z-20 flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border-border/70 bg-card shadow-sm transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-md dark:border-white/[0.12] dark:bg-zinc-950/95">
                {/* Top subtle radial highlight on hover */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/[0.06] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />

                <div className="min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-2">
                    <CardTitle
                      title={item.title}
                      className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight transition-colors duration-200 group-hover:text-primary"
                    >
                      <Link
                        href={item.link}
                        className="block truncate rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring after:absolute after:inset-0 after:z-10"
                      >
                        {item.title}
                      </Link>
                    </CardTitle>

                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/50 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:text-primary"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </CardHeader>

                  <CardContent className="pt-1">
                    <CardDescription className="line-clamp-3 text-sm leading-relaxed">
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </div>

                {/* Permission-gated Edit / Delete controls */}
                {hasActions && (
                  <CardFooter className="relative z-20 mt-2 flex items-center justify-end gap-2 border-t border-border/50 pt-3 opacity-85 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
                    {canEdit && (
                      <Tooltip>
                        <TooltipTrigger render={<span />}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 px-2.5 text-xs"
                            aria-label={`Edit ${item.title}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              editHandler?.(item);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit {item.title}</TooltipContent>
                      </Tooltip>
                    )}

                    {canDelete && (
                      <AlertDialog>
                        <Tooltip>
                          <TooltipTrigger render={<span />}>
                            <AlertDialogTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  className="h-8 gap-1.5 px-2.5 text-xs"
                                  aria-label={`Delete ${item.title}`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </Button>
                              }
                            />
                          </TooltipTrigger>
                          <TooltipContent>Delete {item.title}</TooltipContent>
                        </Tooltip>

                        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete &ldquo;{item.title}&rdquo;?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently
                              delete this category and remove its data.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteHandler?.(item)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </CardFooter>
                )}
              </Card>
            </div>
          );
        })}
      </div>
    </TooltipProvider>
  );
};