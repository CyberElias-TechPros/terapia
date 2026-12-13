// Runs one edge function the way Supabase would, for tests:
//   - serves it on PORT instead of Deno's default
//   - sends its calls to api.paystack.co to the test's stand-in (FAKE_PAYSTACK_URL)
// The function file itself is loaded unchanged.
const port = Number(Deno.env.get('PORT'))
const fakePaystack = Deno.env.get('FAKE_PAYSTACK_URL')

const realFetch = globalThis.fetch
globalThis.fetch = (input: Request | URL | string, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url.startsWith('https://api.paystack.co')) {
    if (!fakePaystack) return Promise.reject(new Error('test: Paystack is not reachable'))
    return realFetch(url.replace('https://api.paystack.co', fakePaystack), init)
  }
  return realFetch(input, init)
}

const realServe = Deno.serve
// deno-lint-ignore no-explicit-any
;(Deno as any).serve = (handler: Deno.ServeHandler) =>
  realServe({ port, hostname: '127.0.0.1', onListen: () => console.log(`listening ${port}`) }, handler)

await import(Deno.env.get('FUNCTION_FILE')!)
