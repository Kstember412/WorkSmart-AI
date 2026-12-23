import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { OutputTool } from "@/lib/tools";

type GenerateResult<T> = { ok: true; id: string; content: T } | { ok: false; error: string };

/**
 * Holds one tool's editable output: restores a saved one by id, runs a generation,
 * and saves edits back to the same saved output.
 */
export function useToolOutput<T, Input>(opts: {
  tool: OutputTool;
  id: string | undefined;
  generate: (input: Input) => Promise<GenerateResult<T>>;
  onGenerated: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const [output, setOutput] = useState<T | null>(null);
  const [loadedId, setLoadedId] = useState<string | undefined>(undefined);
  const [dirty, setDirty] = useState(false);

  const saved = useQuery({
    queryKey: ["output", opts.id],
    enabled: Boolean(opts.id) && opts.id !== loadedId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("outputs")
        .select("id, content")
        .eq("id", opts.id ?? "")
        .eq("tool", opts.tool)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (saved.data && saved.data.id === opts.id && saved.data.id !== loadedId) {
      setOutput(saved.data.content as T);
      setLoadedId(saved.data.id);
      setDirty(false);
    }
  }, [saved.data, opts.id, loadedId]);

  const generate = useMutation({
    mutationFn: opts.generate,
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOutput(result.content);
      setLoadedId(result.id);
      setDirty(false);
      void queryClient.invalidateQueries({ queryKey: ["outputs"] });
      opts.onGenerated(result.id);
    },
    onError: () => toast.error("Something went wrong while generating. Please try again."),
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!loadedId || output === null) return;
      const { error } = await supabase
        .from("outputs")
        .update({ content: output as unknown as NonNullable<Json>, updated_at: new Date().toISOString() })
        .eq("id", loadedId);
      if (error) throw error;
    },
    onSuccess: () => {
      setDirty(false);
      void queryClient.invalidateQueries({ queryKey: ["outputs"] });
      toast.success("Changes saved");
    },
    onError: () => toast.error("Your changes could not be saved. Please try again."),
  });

  return {
    output,
    edit: (next: T) => {
      setOutput(next);
      setDirty(true);
    },
    dirty,
    generate,
    save,
    missing: Boolean(opts.id) && saved.isSuccess && !saved.data && opts.id !== loadedId,
    loadingSaved: saved.isLoading,
  };
}

export function toolSearch(search: Record<string, unknown>): { id?: string } {
  const id = search["id"];
  return typeof id === "string" && id.length > 0 ? { id } : {};
}
