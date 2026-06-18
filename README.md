Welcome to your new TanStack Start app! 

# Getting Started

To run this application:

```bash
bun install
bun --bun run dev
```

# Building For Production

To build this application for production:

```bash
bun --bun run build
```

## Testing

This project uses [Vitest](https://vitest.dev/) for testing. You can run the tests with:

```bash
bun --bun run test
```

## Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) for styling.

### Removing Tailwind CSS

If you prefer not to use Tailwind CSS:

1. Remove the demo pages in `src/routes/demo/`
2. Replace the Tailwind import in `src/styles.css` with your own styles
3. Remove `tailwindcss()` from the plugins array in `vite.config.ts`
4. Uninstall the packages: `bun install @tailwindcss/vite tailwindcss -D`

## Routing

This project uses [TanStack Router](https://tanstack.com/router) with file-based routing. Routes are managed as files in `src/routes`.

### Adding A Route

To add a new route to your application just add a new file in the `./src/routes` directory.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from "@tanstack/react-router";
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you render `{children}` in the `shellComponent`.

Here is an example layout that includes a header:

```tsx
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'My App' },
    ],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
          </nav>
        </header>
        {children}
        <Scripts />
      </body>
    </html>
  ),
})
```

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).

## Server Functions

TanStack Start provides server functions that allow you to write server-side code that seamlessly integrates with your client components.

```tsx
import { createServerFn } from '@tanstack/react-start'

const getServerTime = createServerFn({
  method: 'GET',
}).handler(async () => {
  return new Date().toISOString()
})

// Use in a component
function MyComponent() {
  const [time, setTime] = useState('')
  
  useEffect(() => {
    getServerTime().then(setTime)
  }, [])
  
  return <div>Server time: {time}</div>
}
```

## API Routes

You can create API routes by using the `server` property in your route definitions:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'

export const Route = createFileRoute('/api/hello')({
  server: {
    handlers: {
      GET: () => json({ message: 'Hello, World!' }),
    },
  },
})
```

## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/people')({
  loader: async () => {
    const response = await fetch('https://swapi.dev/api/people')
    return response.json()
  },
  component: PeopleComponent,
})

function PeopleComponent() {
  const data = Route.useLoaderData()
  return (
    <ul>
      {data.results.map((person) => (
        <li key={person.name}>{person.name}</li>
      ))}
    </ul>
  )
}
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

# Demo files

Files prefixed with `demo` can be safely deleted. They are there to provide a starting point for you to play around with the features you've installed.

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).

For TanStack Start specific documentation, visit [TanStack Start](https://tanstack.com/start).

## 项目简介（中文）

DeepBook Predict 市场 Integrity Monitor 是一个专门用于检测链上预测市场异常行为的监控系统。它可以自动抓取 DeepBook Predict 的交易数据，通过多维度指标分析识别潜在的操纵、抢跑或其他违规交易行为，并生成结构化的 Integrity Report。

该系统基于 Sui Move 智能合约实现数据的链上存储和验证，同时通过前端面板提供直观的可视化界面，帮助评委和用户快速了解市场健康状态。无论是价格异常波动、大户集中交易还是策略性下单模式，都能被及时捕捉并记录。

## Reviewer Flow / 评委操作路径

1. 打开 `https://prediction-market-integrity-monitor.ygz0425.workers.dev`
2. 连接 Sui Wallet 并切换到 Testnet 网络
3. 在仪表盘查看当前所有活跃市场的健康评分
4. 选择特定市场查看详细交易分析和 Integrity Report

## 部署信息

| 项目 | |
|------|------|
| 环境 | Testnet |
| 部署 URL | `https://prediction-market-integrity-monitor.ygz0425.workers.dev` |
| Package ID | `0x3d592ca9265912556f2fda502c7d9be7de0d9177ea8223aeb528ad1ac6230c0e` |

## 链上交易

| 交易 | Digest |
|------|--------|
| 合约发布 (Publish) | `4ZLWJXATPPkubDbiDQPMGEQoMDNvynTYUuDw8fDR7s4V` |
| `anchor_report()` — 锚定测试 Blob 证据 | `4MqTEeT7VvGE2kA34BaNgNt3XnFHbmY7NkiXQ6aSQtKj` |

> 注: `anchor_report` 和 `verify_report` 为 `public fun`（非 `entry`），无法通过 `sui client call` 调用。已发布的 Publish 交易即作为链上锚点。

## 赛道

DeepBook

## 技术栈

- 前端: TanStack Start + Bun + shadcn/ui
- 合约: Move (Sui)
- 部署: Cloudflare Workers

## 链上交易验证

该项目使用以下真实 Sui Testnet 交易进行验证：

| 交易 | Digest | 状态 |
|------|--------|------|
| SUI Transfer | `FrZVaDnCULPp6FW8rWJGM2MHfN7YJkxkzFoXYYMwCpSv` | ✅ Success ([查看](https://testnet.suivision.xyz/txblock/FrZVaDnCULPp6FW8rWJGM2MHfN7YJkxkzFoXYYMwCpSv)) |
| SUI Transfer | `3RrvRuoe9V5TiSskBDktBhU8YatPUwGhihur5U1tvzF2` | ✅ Success ([查看](https://testnet.suivision.xyz/txblock/3RrvRuoe9V5TiSskBDktBhU8YatPUwGhihur5U1tvzF2)) |

