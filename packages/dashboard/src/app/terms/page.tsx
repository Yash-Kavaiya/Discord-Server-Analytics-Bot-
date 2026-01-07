export default function TermsPage() {
    return (
        <div className="min-h-screen p-8 max-w-4xl mx-auto space-y-8">
            <header className="mb-12 border-b border-white/10 pb-8">
                <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
                <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
            </header>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">1. Acceptance of Terms</h2>
                <p className="text-zinc-300">
                    By adding "Analytics Bot" (the "Service") to your Discord server or accessing our dashboard, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">2. Description of Service</h2>
                <p className="text-zinc-300">
                    Analytics Bot provides data aggregation and visualization services for Discord communities. We strive to provide accurate and up-to-date metrics but do not guarantee complete accuracy or uninterrupted availability of the service.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">3. User Conduct</h2>
                <p className="text-zinc-300">
                    You agree not to modify, reverse engineer, or abuse the Service. The Service must not be used to violate Discord's Terms of Service or Community Guidelines. We reserve the right to terminate access to the Service for any user or server found to be in violation of these terms.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">4. Disclaimer of Warranties</h2>
                <p className="text-zinc-300">
                    The Service is provided "AS IS" and "AS AVAILABLE" without warranties of any kind, either express or implied. We do not warrant that the service will meet your specific requirements or be uninterrupted, secure, or error-free.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">5. Limitation of Liability</h2>
                <p className="text-zinc-300">
                    In no event shall the developers of Analytics Bot be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of the Service.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">6. Changes to Terms</h2>
                <p className="text-zinc-300">
                    We reserve the right to modify these terms at any time. Your continued use of the Service after any such changes constitutes your acceptance of the new Terms of Service.
                </p>
            </section>
        </div>
    );
}
