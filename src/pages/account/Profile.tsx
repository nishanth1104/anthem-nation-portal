import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import IdentitySection from './components/IdentitySection';
import { Loader2 } from 'lucide-react';

export default function Profile() {
    const { user, profile, loading } = useAuth();

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center py-20">
                    <div className="text-center">
                        <Loader2 className="h-8 w-8 animate-spin text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Loading profile...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="max-w-2xl">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
                    <p className="text-gray-500 mt-2 text-sm">Manage your account settings and preferences</p>
                </div>

                {/* Sections */}
                <div className="space-y-6">
                    <IdentitySection />
                </div>
            </div>
        </DashboardLayout>
    );
}
