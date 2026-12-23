'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ContactFormSchema, type ContactFormData } from '@/schemas/contact';
import { CircleCheck } from 'lucide-react';

const fields = [
  { name: 'name', label: 'Name', placeholder: 'Jamie Smith' },
  { name: 'email', label: 'Email', placeholder: 'jamie@example.com' },
  { name: 'subject', label: 'Subject', placeholder: 'Product question' },
  { name: 'message', label: 'Message', placeholder: 'What would you like to ask?' },
] as const;

export default function ContactForm() {
  const [checked, setChecked] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isReady },
  } = useForm<ContactFormData>({
    resolver: zodResolver(ContactFormSchema),
  });

  return (
    <form
      noValidate
      autoComplete="off"
      onChange={() => setChecked(false)}
      onSubmit={handleSubmit(() => setChecked(true))}
      className="bg-surface grid gap-5 rounded-sm p-5 sm:grid-cols-2 sm:p-8"
    >
      <p className="text-muted text-sm sm:col-span-2">All fields are required.</p>
      {fields.map(({ name, label, placeholder }) => {
        const error = errors[name];
        const props = {
          ...register(name),
          id: name,
          placeholder,
          required: true,
          disabled: !isReady,
          'aria-invalid': Boolean(error),
          'aria-describedby': error ? `${name}-error` : undefined,
        };
        return (
          <div
            key={name}
            className={name === 'subject' || name === 'message' ? 'sm:col-span-2' : undefined}
          >
            <label htmlFor={name} className="mb-2 block text-sm font-medium">
              {label}
            </label>
            {name === 'message' ? (
              <textarea {...props} className="field min-h-36 w-full resize-y" rows={5} />
            ) : (
              <input
                {...props}
                className="field w-full"
                type={name === 'email' ? 'email' : 'text'}
              />
            )}
            {error && (
              <p className="field-error" role="alert" id={`${name}-error`}>
                {error.message}
              </p>
            )}
          </div>
        );
      })}
      <div className="sm:col-span-2">
        <button
          className="button w-full sm:w-auto"
          type="submit"
          disabled={!isReady || isSubmitting}
        >
          Check message
        </button>
        <div role="status">
          {checked && (
            <p className="mt-4 flex items-center gap-2 text-sm">
              <CircleCheck aria-hidden="true" size={20} className="shrink-0" />
              All fields look good. This demo message was not sent.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
