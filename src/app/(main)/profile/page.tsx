import { auth } from "@/lib/auth"
import { signOut } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { LogOut, User } from "lucide-react"

export default async function ProfilePage() {
  const session = await auth()

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">个人中心</h1>

      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="h-12 w-12 bg-emerald-100 rounded-full flex items-center justify-center">
            <User className="h-6 w-6 text-emerald-700" />
          </div>
          <div>
            <p className="font-semibold">{session?.user?.name || "用户"}</p>
            <p className="text-sm text-muted-foreground">{session?.user?.email}</p>
          </div>
        </CardContent>
      </Card>

      <form
        action={async () => {
          "use server"
          await signOut({ redirectTo: "/login" })
        }}
      >
        <Button variant="outline" className="w-full gap-2" type="submit">
          <LogOut className="h-4 w-4" />
          退出登录
        </Button>
      </form>
    </div>
  )
}