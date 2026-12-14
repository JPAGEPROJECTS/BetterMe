import { signInWithGoogle } from "@/actions/auth";
import { Button } from "@/components/ui";

export function GoogleButton({ next }: { next?: string }) {
  return (
    <form action={signInWithGoogle}>
      {next && <input type="hidden" name="next" value={next} />}
      <Button type="submit" variant="secondary" className="w-full">
        Continuar con Google
      </Button>
    </form>
  );
}
