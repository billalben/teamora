"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CreateWorkspaceForm } from "./create-workspace-form";

export function CreateWorkspace({ idPrefix = "create-workspace" }: { idPrefix?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          id={`${idPrefix}-trigger`}
          render={
            <DialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Create workspace"
                  className="size-12 rounded-xl border-2 border-dashed border-muted-foreground/50 text-muted-foreground transition-all duration-200 hover:rounded-lg hover:border-muted-foreground"
                >
                  <PlusIcon className="size-5" />
                </Button>
              }
            />
          }
        />

        <TooltipContent side="right">Create workspace</TooltipContent>
      </Tooltip>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a workspace</DialogTitle>
          <DialogDescription>It gets its own channels, members and messages.</DialogDescription>
        </DialogHeader>

        <CreateWorkspaceForm id={`${idPrefix}-form`} onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
