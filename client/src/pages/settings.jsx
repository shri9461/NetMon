import * as React from "react";
import { useAuth } from "@/hooks/use-auth";
import { LayoutShell } from "@/components/layout-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    User,
    Globe,
    Bell,
    Shield,
    Save,
    Network
} from "lucide-react";

export default function Settings() {
    const { user } = useAuth();

    return (
        <LayoutShell>
            <div className="space-y-8">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Settings</h1>
                    <p className="text-muted-foreground mt-1">Manage your network preferences and account settings.</p>
                </div>

                <div className="grid gap-6">
                    {/* Network Configuration */}
                    <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Network className="mr-2 h-5 w-5 text-primary" />
                                Network Scan Configuration
                            </CardTitle>
                            <CardDescription>
                                Define the default parameters for automated and manual network discovery.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="scan-range">Default IP Range</Label>
                                    <Input id="scan-range" defaultValue="192.168.1.1-255" />
                                    <p className="text-xs text-muted-foreground">Example: 192.168.1.0/24 or 192.168.1.1-100</p>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="scan-interval">Auto-Scan Interval (min)</Label>
                                    <Input id="scan-interval" type="number" defaultValue="60" />
                                </div>
                            </div>

                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <Label>Aggressive Scanning</Label>
                                    <p className="text-sm text-muted-foreground">Use more threads to speed up discovery (may be detected as port scanning).</p>
                                </div>
                                <Switch defaultChecked={false} />
                            </div>

                            <Button className="w-full sm:w-auto">
                                <Save className="mr-2 h-4 w-4" />
                                Save Network Config
                            </Button>
                        </CardContent>
                    </Card>

                    {/* User Profile */}
                    <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <User className="mr-2 h-5 w-5 text-primary" />
                                User Profile
                            </CardTitle>
                            <CardDescription>
                                Your account information and authentication preferences.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="username">Username</Label>
                                    <Input id="username" value={user?.username} disabled />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="role">Role</Label>
                                    <Input id="role" value="Network Administrator" disabled />
                                </div>
                            </div>
                            <Button variant="outline">Change Password</Button>
                        </CardContent>
                    </Card>

                    {/* Preferences */}
                    <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Bell className="mr-2 h-5 w-5 text-primary" />
                                Notifications & Security
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <Label>Email Alerts</Label>
                                    <p className="text-sm text-muted-foreground">Receive notifications when key devices go offline.</p>
                                </div>
                                <Switch defaultChecked={true} />
                            </div>
                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <Label>Dark Mode</Label>
                                    <p className="text-sm text-muted-foreground">Enable dark interface for better night viewing.</p>
                                </div>
                                <Switch defaultChecked={false} />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </LayoutShell>
    );
}
