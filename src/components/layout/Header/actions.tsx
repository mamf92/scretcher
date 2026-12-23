'use client';

import { useRef } from 'react';
import { Menu, ShoppingBag, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartStore, useCartHydrated } from '@/store/cartStore';

type NavItem = { href: string; label: string };

function QuickSearch({ close }: { close?: () => void }) {
  return (
    <form
      action="/#shop"
      method="get"
      role="search"
      aria-label="Site"
      onSubmit={close}
      className="relative"
    >
      <input
        name="q"
        type="search"
        aria-label="Search all products"
        maxLength={120}
        placeholder="Search products"
        className="bg-surface placeholder:text-muted h-11 w-full rounded-sm border border-transparent ps-3 pe-12 lg:w-45 lg:text-sm xl:w-56"
      />
      <button className="icon-button absolute inset-y-0 end-0 min-h-11" aria-label="Search">
        <Search size={19} aria-hidden />
      </button>
    </form>
  );
}

export default function HeaderActions({ links }: { links: NavItem[] }) {
  const ready = useCartHydrated();
  const count = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const navItems = (items: NavItem[]) =>
    items.map(({ href, label }) => (
      <Link
        key={href}
        href={href}
        aria-current={href === path ? 'page' : undefined}
        className="inline-flex min-h-11 items-center underline-offset-6 hover:underline aria-[current]:underline"
        onClick={close}
      >
        {label}
      </Link>
    ));
  return (
    <>
      <nav
        className="hidden items-center gap-6 text-[.95rem] font-medium lg:flex xl:gap-9"
        aria-label="Main"
      >
        {navItems(links)}
      </nav>
      <div className="flex items-center gap-1 lg:gap-5">
        <div className="hidden lg:block">
          <QuickSearch />
        </div>
        <Link
          href="/cart"
          aria-label={`Cart, ${ready ? count : 0} items`}
          className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 font-medium"
        >
          <ShoppingBag size={21} strokeWidth={1.7} aria-hidden />
          <span className="bg-accent min-w-5 rounded-full px-1 text-center text-xs/5 font-bold text-[#142b35]">
            {ready ? count : 0}
          </span>
        </Link>
        <button
          className="icon-button lg:hidden"
          onClick={() => dialog.current?.showModal()}
          aria-label="Menu and search"
          aria-haspopup="dialog"
        >
          <Menu aria-hidden />
        </button>
      </div>
      <dialog
        ref={dialog}
        className="bg-background text-foreground ml-auto h-dvh max-h-none w-96 max-w-[95vw] p-6 backdrop:bg-black/50"
        aria-label="Menu and search"
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="eyebrow">Menu</span>
          <button className="icon-button" aria-label="Close menu" onClick={close}>
            <X aria-hidden />
          </button>
        </div>
        <QuickSearch close={close} />
        <nav aria-label="Mobile" className="font-heading mt-6 flex flex-col text-2xl">
          {navItems([
            ...links,
            { href: '/categories', label: 'All categories' },
            { href: '/about', label: 'About' },
            { href: '/contact', label: 'Contact' },
          ])}
        </nav>
      </dialog>
    </>
  );
}
