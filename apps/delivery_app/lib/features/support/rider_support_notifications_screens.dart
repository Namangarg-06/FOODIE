import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderNotificationsScreen extends ConsumerStatefulWidget {
  const RiderNotificationsScreen({super.key});

  @override
  ConsumerState<RiderNotificationsScreen> createState() =>
      _RiderNotificationsScreenState();
}

class _RiderNotificationsScreenState
    extends ConsumerState<RiderNotificationsScreen> {
  List<Map<String, dynamic>> _items = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await ref.read(riderApiProvider).get('/notifications') as List;
      _items = raw.cast<Map<String, dynamic>>();
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          TextButton(
            onPressed: () async {
              try {
                await ref.read(riderApiProvider).patch('/notifications/read-all');
                _load();
              } on RiderApiException catch (e) {
                if (mounted) {
                  ScaffoldMessenger.of(context)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Mark all read'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _items.isEmpty
                  ? const Center(child: Text('No notifications yet.'))
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _items.length,
                      separatorBuilder: (_, __) => const Divider(),
                      itemBuilder: (_, i) {
                        final n = _items[i];
                        return ListTile(
                          title: Text(
                            '${n['title'] ?? ''}',
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                          subtitle: Text('${n['body'] ?? ''}'),
                          onTap: () async {
                            try {
                              await ref
                                  .read(riderApiProvider)
                                  .patch('/notifications/${n['id']}/read');
                              _load();
                            } catch (_) {}
                          },
                        );
                      },
                    ),
    );
  }
}

class RiderSupportScreen extends ConsumerStatefulWidget {
  const RiderSupportScreen({super.key});

  @override
  ConsumerState<RiderSupportScreen> createState() => _RiderSupportScreenState();
}

class _RiderSupportScreenState extends ConsumerState<RiderSupportScreen> {
  List<Map<String, dynamic>> _tickets = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw =
          await ref.read(riderApiProvider).get('/support/tickets/my') as List;
      _tickets = raw.cast<Map<String, dynamic>>();
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _newTicket() async {
    final subjectCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String category = 'DELIVERY_ISSUE';

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: const Text('Report Issue'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  value: category,
                  items: const [
                    DropdownMenuItem(
                        value: 'DELIVERY_ISSUE', child: Text('Delivery Issue')),
                    DropdownMenuItem(
                        value: 'CUSTOMER_ISSUE', child: Text('Customer Issue')),
                    DropdownMenuItem(
                        value: 'RESTAURANT_ISSUE',
                        child: Text('Restaurant Issue')),
                    DropdownMenuItem(
                        value: 'PAYOUT_ISSUE', child: Text('Payout Issue')),
                    DropdownMenuItem(value: 'OTHER', child: Text('Other')),
                  ],
                  onChanged: (v) => setS(() => category = v ?? 'DELIVERY_ISSUE'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: subjectCtrl,
                  decoration: const InputDecoration(labelText: 'Subject'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration:
                      const InputDecoration(labelText: 'Describe the problem'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                try {
                  await ref.read(riderApiProvider).post(
                    '/support/tickets',
                    data: {
                      'category': category,
                      'subject': subjectCtrl.text.trim(),
                      'description': descCtrl.text.trim(),
                    },
                  );
                  if (ctx.mounted) Navigator.pop(ctx, true);
                } on RiderApiException catch (e) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx)
                        .showSnackBar(SnackBar(content: Text(e.message)));
                  }
                }
              },
              child: const Text('Submit'),
            ),
          ],
        ),
      ),
    );
    if (ok == true) _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Rider Support')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newTicket,
        backgroundColor: RiderColors.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.support_agent_rounded),
        label: const Text('Report Issue'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _tickets.isEmpty
                  ? const Center(
                      child: Text('No support tickets. Tap Report Issue for help.'),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _tickets.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 10),
                      itemBuilder: (_, i) {
                        final t = _tickets[i];
                        return Card(
                          child: ListTile(
                            title: Text('${t['subject'] ?? 'Ticket'}'),
                            subtitle: Text(
                              '#${t['ticketNumber'] ?? ''} • ${t['category'] ?? ''}',
                            ),
                            trailing: Chip(
                              label: Text(
                                '${t['status'] ?? 'OPEN'}'.replaceAll('_', ' '),
                                style: const TextStyle(fontSize: 10),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
    );
  }
}
