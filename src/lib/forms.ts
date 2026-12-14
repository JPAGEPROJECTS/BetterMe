import { startTransition, type FormEvent } from "react";

/**
 * React 19 resetea un <form action={...}> tras cada envío, lo que borra lo escrito
 * cuando el servidor devuelve un error de validación. Este onSubmit envía el mismo
 * FormData a la acción sin resetear. Se mantiene `action` en el form como respaldo sin JS.
 */
export function submitWithoutReset(action: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const form = new FormData(event.currentTarget, submitter);
    startTransition(() => action(form));
  };
}
