import { createFileRoute } from '@tanstack/react-router'

function Test404Page() {
  return (
    <div className="p-8">
      <h1>测试404功能</h1>
      <p>访问以下链接测试404页面：</p>
      <ul className="mt-4 space-y-2">
        <li>
          <a href="/non-existent-page" className="text-blue-600 hover:underline">
            /non-existent-page
          </a>
        </li>
        <li>
          <a href="/another/invalid/path" className="text-blue-600 hover:underline">
            /another/invalid/path
          </a>
        </li>
        <li>
          <a href="/dashboard/invalid" className="text-blue-600 hover:underline">
            /dashboard/invalid
          </a>
        </li>
      </ul>
    </div>
  )
}

export const Route = createFileRoute('/test-404')({
  component: Test404Page,
})