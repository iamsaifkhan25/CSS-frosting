'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Coffee, Heart, Lock, Mail, ShieldCheck, Star } from 'lucide-react'
import Footer from '@/components/Footer'
import { GithubIcon } from '@/components/icons'
import { SITE } from '@/lib/site'
import {
  DONATION_TIERS,
  MAX_SUPPORT_MESSAGE_LENGTH,
  MIN_DONATION_CENTS,
  formatUsd,
  parseDollarsToCents,
} from '@/lib/donation-config'
import {
  PaymentFlowError,
  createOrder,
  createTurnstileController,
  getPublicConfig,
  loadRazorpayCheckout,
  userMessageForError,
  verifyWithRetry,
  type PublicConfig,
} from '@/lib/donations'

type TierId = (typeof DONATION_TIERS)[number]['id'] | 'custom'
type Phase = 'idle' | 'checking' | 'creating' | 'checkout' | 'verifying'
type Notice = { tone: 'error' | 'warning'; text: string } | null
type Receipt = { amount: number; paymentId?: string; message: string; pending: boolean }

const PHASE_LABEL: Record<Phase, string> = {
  idle: '',
  checking: 'Running a quick security check…',
  creating: 'Opening Razorpay…',
  checkout: 'Finish the payment in Razorpay…',
  verifying: 'Confirming your payment…',
}

export default function SupportClient() {
  const [config, setConfig] = useState<PublicConfig | null>(null)
  const [configState, setConfigState] = useState<'loading' | 'ready' | 'unavailable'>('loading')

  const [tier, setTier] = useState<TierId>(DONATION_TIERS[0].id)
  const [custom, setCustom] = useState('20')
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [notice, setNotice] = useState<Notice>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const turnstileBox = useRef<HTMLDivElement>(null)
  const turnstile = useRef<ReturnType<typeof createTurnstileController> | null>(null)
  const customInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    getPublicConfig()
      .then((c) => {
        if (cancelled) return
        setConfig(c)
        setConfigState(c.paymentsEnabled && c.turnstileSiteKey ? 'ready' : 'unavailable')
      })
      .catch(() => {
        if (!cancelled) setConfigState('unavailable')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Start the (usually invisible) Turnstile check as soon as payments are on,
  // so a token is ready by the time the visitor presses the button.
  useEffect(() => {
    if (configState !== 'ready' || !config?.turnstileSiteKey || !turnstileBox.current) return
    const controller = createTurnstileController(turnstileBox.current, config.turnstileSiteKey)
    turnstile.current = controller
    controller.getToken().catch(() => {})
    return () => {
      controller.destroy()
      turnstile.current = null
    }
  }, [configState, config])

  const maxCents = config?.maxAmount ?? 100_000
  const busy = phase !== 'idle'

  function selectedCents(): number | null {
    if (tier !== 'custom') return (DONATION_TIERS.find((t) => t.id === tier)?.dollars ?? 0) * 100
    return parseDollarsToCents(custom)
  }

  function validate(): number | null {
    const cents = selectedCents()
    if (cents === null || cents < MIN_DONATION_CENTS || cents > maxCents) {
      setNotice({ tone: 'warning', text: `Enter an amount between $${formatUsd(MIN_DONATION_CENTS)} and $${formatUsd(maxCents)}, with at most two decimals.` })
      customInput.current?.focus()
      return null
    }
    if (message.length > MAX_SUPPORT_MESSAGE_LENGTH) {
      setNotice({ tone: 'warning', text: `Please keep the note under ${MAX_SUPPORT_MESSAGE_LENGTH} characters.` })
      return null
    }
    return cents
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setNotice(null)
    const amount = validate()
    if (amount === null) return
    const note = message.trim()

    const controller = turnstile.current
    if (!controller) {
      setNotice({ tone: 'error', text: userMessageForError(new PaymentFlowError('', 'PAYMENT_CONFIGURATION_ERROR')) })
      return
    }

    let verifying = false
    setPhase('checking')
    try {
      const [checkoutLoaded, token] = await Promise.all([loadRazorpayCheckout(), controller.getToken()])
      if (!checkoutLoaded || !window.Razorpay) throw new PaymentFlowError('Checkout did not load.', 'RAZORPAY_LOAD_FAILED')

      setPhase('creating')
      const order = await createOrder(amount, token)
      controller.reset()

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: SITE.name,
        description: 'Support a free, open-source tool',
        theme: { color: '#18181b' },
        handler: (response: Parameters<typeof verifyWithRetry>[0]) => {
          verifying = true
          setPhase('verifying')
          verifyWithRetry(response, order.orderContext)
            .then((result) => {
              setReceipt({ amount, paymentId: result.paymentId, message: note, pending: !result.confirmed })
              setMessage('')
            })
            .catch(() => {
              setNotice({
                tone: 'error',
                text: 'Razorpay returned a result, but this site could not confirm it. Please don’t pay again yet; check your Razorpay receipt or get in touch.',
              })
            })
            .finally(() => setPhase('idle'))
        },
        modal: {
          ondismiss: () => {
            if (!verifying) setPhase('idle')
          },
        },
      })
      checkout.on('payment.failed', () => {
        setNotice({ tone: 'error', text: 'The payment didn’t go through. You can try again or use a different method.' })
      })
      checkout.open()
      setPhase('checkout')
    } catch (error) {
      controller.reset()
      setNotice({ tone: 'error', text: userMessageForError(error) })
      setPhase('idle')
    }
  }

  const amountLabel = (() => {
    const cents = selectedCents()
    return cents !== null && cents >= MIN_DONATION_CENTS ? `$${formatUsd(cents)}` : ''
  })()

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 bg-[#050505] relative overflow-hidden py-16 md:py-24 px-6 flex flex-col items-center">
        <div className="absolute inset-0 pointer-events-none z-0" aria-hidden="true">
          <div className="absolute top-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tr from-pink-600/10 to-purple-500/10 blur-[120px]" />
          <div className="absolute bottom-[0%] left-[-10%] w-[45vw] h-[45vw] rounded-full bg-gradient-to-tr from-cyan-600/10 to-blue-500/10 blur-[140px]" />
        </div>

        <div className="relative z-10 w-full max-w-5xl flex flex-col gap-8">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-white/50 hover:text-white transition-colors w-fit">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <header className="space-y-3">
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">Support CSS Frosting</h1>
            <p className="text-sm text-white/60 max-w-xl leading-relaxed">
              CSS Frosting is free, has no ads and needs no account. If it saved you some time, you can chip in. Every dollar goes towards
              hosting and the next feature.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section
              aria-label="Make a contribution"
              className="lg:col-span-7 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
            >
              {receipt ? (
                <ThankYou receipt={receipt} onAgain={() => setReceipt(null)} />
              ) : configState === 'loading' ? (
                <p className="text-xs text-white/50" role="status">
                  Loading payment options…
                </p>
              ) : configState === 'unavailable' ? (
                <Unavailable />
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  <fieldset className="space-y-3" disabled={busy}>
                    <legend className="text-[10px] font-mono uppercase tracking-widest text-white/50 mb-3">Choose an amount (USD)</legend>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[...DONATION_TIERS, { id: 'custom' as const, label: 'Your call', dollars: 0 }].map((t) => {
                        const checked = tier === t.id
                        return (
                          <label
                            key={t.id}
                            className={`cursor-pointer rounded-xl border p-3 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-purple-400 ${
                              checked ? 'border-purple-400/60 bg-purple-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="tier"
                              value={t.id}
                              checked={checked}
                              onChange={() => {
                                setTier(t.id)
                                setNotice(null)
                                if (t.id === 'custom') requestAnimationFrame(() => customInput.current?.select())
                              }}
                              className="sr-only"
                            />
                            <span className="block text-lg font-bold">{t.id === 'custom' ? 'Custom' : `$${t.dollars}`}</span>
                            <span className="block text-[11px] text-white/50">{t.label}</span>
                          </label>
                        )
                      })}
                    </div>

                    {tier === 'custom' && (
                      <div className="space-y-1">
                        <label htmlFor="custom-amount" className="text-[10px] font-mono uppercase tracking-widest text-white/50">
                          Custom amount
                        </label>
                        <div className="flex items-center rounded-xl border border-white/10 bg-white/5 focus-within:border-purple-400/50">
                          <span className="pl-4 text-sm text-white/50" aria-hidden="true">
                            $
                          </span>
                          <input
                            ref={customInput}
                            id="custom-amount"
                            inputMode="decimal"
                            autoComplete="off"
                            value={custom}
                            onChange={(e) => {
                              setCustom(e.target.value)
                              setNotice(null)
                            }}
                            aria-describedby="custom-amount-hint"
                            className="w-full bg-transparent px-2 py-2.5 text-sm text-white focus:outline-none"
                          />
                          <span className="pr-4 text-xs text-white/40">USD</span>
                        </div>
                        <p id="custom-amount-hint" className="text-[11px] text-white/40">
                          Between ${formatUsd(MIN_DONATION_CENTS)} and ${formatUsd(maxCents)}.
                        </p>
                      </div>
                    )}
                  </fieldset>

                  <div className="space-y-1">
                    <label htmlFor="support-note" className="text-[10px] font-mono uppercase tracking-widest text-white/50">
                      Note (optional)
                    </label>
                    <textarea
                      id="support-note"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      maxLength={MAX_SUPPORT_MESSAGE_LENGTH}
                      rows={3}
                      disabled={busy}
                      placeholder="A feature you'd like, or just a hello"
                      className="w-full bg-white/5 border border-white/10 focus:border-purple-400/50 rounded-xl px-4 py-3 text-xs text-white placeholder-white/25 focus:outline-none resize-none"
                    />
                    <p className="text-[11px] text-white/40">
                      Notes aren’t stored. After the payment you can email it to me in one click.
                    </p>
                  </div>

                  <div ref={turnstileBox} className="empty:hidden" />

                  {notice && (
                    <div
                      role="alert"
                      className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                        notice.tone === 'error' ? 'bg-rose-500/10 border-rose-500/25 text-rose-200' : 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                      }`}
                    >
                      {notice.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full bg-white hover:bg-white/90 text-black font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                  >
                    {busy ? (
                      <>
                        <span className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" aria-hidden="true" />
                        <span>{PHASE_LABEL[phase]}</span>
                      </>
                    ) : (
                      <>
                        <Heart className="w-4 h-4" />
                        <span>Support {amountLabel && `with ${amountLabel}`}</span>
                      </>
                    )}
                  </button>
                  <p className="sr-only" role="status" aria-live="polite">
                    {PHASE_LABEL[phase]}
                  </p>
                </form>
              )}
            </section>

            <aside className="lg:col-span-5 space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-300" />
                  How payment works
                </h2>
                <ul className="text-xs text-white/60 leading-relaxed space-y-2 list-disc pl-4">
                  <li>Payment happens in Razorpay Checkout. Card details go straight to Razorpay and never touch this site.</li>
                  <li>Amounts are in US dollars. Your bank may convert and show the charge in your own currency.</li>
                  <li>This is a voluntary contribution, not a purchase. Nothing on the site is locked behind it.</li>
                  <li>A Cloudflare Turnstile check keeps bots out. It is usually invisible.</li>
                </ul>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-300" />
                  Other ways to help
                </h2>
                <p className="text-xs text-white/60 leading-relaxed">
                  Star the repo, report a bug, or share a preset you made. It all helps just as much.
                </p>
                <a
                  href={SITE.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg px-3 py-2"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  Star on GitHub
                </a>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

function Unavailable() {
  return (
    <div className="space-y-3" role="status">
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <Coffee className="w-5 h-5 text-pink-300" />
        Online payments are switched off right now
      </h2>
      <p className="text-xs text-white/60 leading-relaxed">
        Thanks for wanting to help. Contributions can’t be taken at the moment, but starring the project or sending feedback helps a lot too.
      </p>
      <Link href="/contact" className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 hover:text-purple-200 underline">
        <Mail className="w-3.5 h-3.5" />
        Say hello instead
      </Link>
    </div>
  )
}

function ThankYou({ receipt, onAgain }: { receipt: Receipt; onAgain: () => void }) {
  const amount = `$${formatUsd(receipt.amount)}`
  const mailto = receipt.message
    ? `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(`A note with my ${amount} contribution to ${SITE.name}`)}&body=${encodeURIComponent(
        `${receipt.message}\n\nPayment ID: ${receipt.paymentId ?? 'n/a'}`,
      )}`
    : null

  return (
    <div className="space-y-4" role="status">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        {receipt.pending ? <ShieldCheck className="w-6 h-6 text-amber-300" /> : <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
        {receipt.pending ? 'Payment received, confirming…' : `Thank you! ${amount} received.`}
      </h2>
      <p className="text-xs text-white/60 leading-relaxed">
        {receipt.pending
          ? 'Razorpay authenticated your payment and is finishing it now. Please don’t pay again; your receipt email will confirm it.'
          : 'Your contribution is confirmed. Razorpay will email you a receipt.'}
      </p>
      {receipt.paymentId && (
        <p className="text-[11px] font-mono text-white/40">
          Payment ID: <span className="text-white/70 select-all">{receipt.paymentId}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {mailto && (
          <a href={mailto} className="inline-flex items-center gap-2 bg-white text-black font-bold text-xs rounded-xl px-4 py-2">
            <Mail className="w-3.5 h-3.5" />
            Email my note
          </a>
        )}
        <button onClick={onAgain} className="text-xs text-white/60 hover:text-white underline cursor-pointer">
          Back to the form
        </button>
      </div>
    </div>
  )
}
