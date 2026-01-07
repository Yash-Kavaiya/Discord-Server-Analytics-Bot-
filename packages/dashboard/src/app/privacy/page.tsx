export default function PrivacyPage() {
    return (
        <div className="min-h-screen p-8 max-w-4xl mx-auto space-y-8">
            <header className="mb-12 border-b border-white/10 pb-8">
                <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
                <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
            </header>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">1. Information We Collect</h2>
                <p className="text-zinc-300">
                    When you add our Bot to your Discord server, we automatically collect certain data to provide analytics services. This includes:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-zinc-300">
                    <li><strong>Server Information:</strong> Guild ID, name, icon, and member count.</li>
                    <li><strong>Channel Information:</strong> Channel IDs and names for tracking activity per channel.</li>
                    <li><strong>Usage Metrics:</strong> Aggregate counts of messages sent and voice channel duration.</li>
                    <li><strong>User Information:</strong> User IDs for calculating retention and engagement metrics.</li>
                </ul>
                <div className="bg-zinc-800/50 p-4 rounded-lg border border-white/5 mt-4">
                    <p className="font-medium text-white">Important:</p>
                    <p className="text-sm text-zinc-400">We do <strong>not</strong> store the content of your messages. We only increment counters (e.g., "User X sent a message in Channel Y") to generate statistics.</p>
                </div>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">2. How We Use Your Information</h2>
                <p className="text-zinc-300">
                    The collected data is used exclusively for:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-zinc-300">
                    <li>Generating analytics charts and reports for your server dashboard.</li>
                    <li>Providing historical trends of server growth and activity.</li>
                    <li>Authenticating your access to the dashboard.</li>
                </ul>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">3. Data Retention</h2>
                <p className="text-zinc-300">
                    We retain analytics data (hourly/daily summaries) indefinitely to provide you with historical insights. You may request the deletion of your server's data by contacting us or removing the bot from your server.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">4. Data Sharing</h2>
                <p className="text-zinc-300">
                    We do not sell, trade, or otherwise transfer your data to outside parties in any way. Data is strictly visible only to users with "Manage Server" permissions for that specific Discord server.
                </p>
            </section>

            <section className="space-y-4">
                <h2 className="text-2xl font-semibold text-primary">5. Contact Us</h2>
                <p className="text-zinc-300">
                    If you have questions about this Privacy Policy, please contact us on our Support Discord Server or via the App Directory support page.
                </p>
            </section>
        </div>
    );
}
