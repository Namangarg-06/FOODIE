import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class PartnerProfileScreen extends ConsumerWidget {
  const PartnerProfileScreen({super.key});

  Future<void> _showBankDialog(BuildContext context, WidgetRef ref) async {
    final nameCtrl = TextEditingController();
    final accCtrl = TextEditingController();
    final ifscCtrl = TextEditingController();
    final bankCtrl = TextEditingController();
    final upiCtrl = TextEditingController();

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Bank & Payout Details'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Account Holder Name')),
              const SizedBox(height: 8),
              TextField(controller: accCtrl, decoration: const InputDecoration(labelText: 'Account Number')),
              const SizedBox(height: 8),
              TextField(controller: ifscCtrl, decoration: const InputDecoration(labelText: 'IFSC Code')),
              const SizedBox(height: 8),
              TextField(controller: bankCtrl, decoration: const InputDecoration(labelText: 'Bank Name')),
              const SizedBox(height: 8),
              TextField(controller: upiCtrl, decoration: const InputDecoration(labelText: 'UPI ID (optional)')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              try {
                await ref.read(partnerApiProvider).patch(
                  '/partner/profile/bank-details',
                  data: {
                    'bankAccountName': nameCtrl.text.trim(),
                    'bankAccountNumber': accCtrl.text.trim(),
                    'bankIfscCode': ifscCtrl.text.trim(),
                    'bankName': bankCtrl.text.trim(),
                    if (upiCtrl.text.trim().isNotEmpty) 'upiId': upiCtrl.text.trim(),
                  },
                );
                ref.invalidate(partnerProfileProvider);
                if (ctx.mounted) Navigator.pop(ctx);
              } on PartnerApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  Future<void> _showDocDialog(BuildContext context, WidgetRef ref) async {
    String docType = 'FSSAI';
    final numCtrl = TextEditingController();
    final urlCtrl = TextEditingController();

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Submit KYC Document'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<String>(
                value: docType,
                items: const ['FSSAI', 'GST', 'PAN', 'SHOP_LICENSE', 'BANK_PROOF']
                    .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                    .toList(),
                onChanged: (v) => docType = v ?? 'FSSAI',
              ),
              const SizedBox(height: 8),
              TextField(controller: numCtrl, decoration: const InputDecoration(labelText: 'Document Number')),
              const SizedBox(height: 8),
              TextField(controller: urlCtrl, decoration: const InputDecoration(labelText: 'Uploaded Document URL')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              try {
                await ref.read(partnerApiProvider).post(
                  '/partner/documents',
                  data: {
                    'docType': docType,
                    'documentNumber': numCtrl.text.trim(),
                    'fileUrl': urlCtrl.text.trim(),
                  },
                );
                ref.invalidate(partnerProfileProvider);
                if (ctx.mounted) Navigator.pop(ctx);
              } on PartnerApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Submit'),
          ),
        ],
      ),
    );
  }

  Future<void> _showChangePasswordDialog(
      BuildContext context, WidgetRef ref) async {
    final currentCtrl = TextEditingController();
    final newCtrl = TextEditingController();

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Change Password'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: currentCtrl,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Current Password'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: newCtrl,
              obscureText: true,
              decoration:
                  const InputDecoration(labelText: 'New Password (min 8 chars)'),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              if (newCtrl.text.length < 8) {
                ScaffoldMessenger.of(ctx).showSnackBar(
                  const SnackBar(
                      content: Text('Password must be at least 8 characters.')),
                );
                return;
              }
              try {
                await ref.read(partnerApiProvider).post(
                  '/users/change-password',
                  data: {
                    'currentPassword': currentCtrl.text,
                    'newPassword': newCtrl.text,
                  },
                );
                if (ctx.mounted) {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Password updated securely.')),
                  );
                }
              } on PartnerApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Update'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(partnerProfileProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Partner Profile & KYC')),
      body: profileAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(message: e.toString()),
        data: (p) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              child: ListTile(
                title: Text(p.businessName,
                    style: const TextStyle(fontWeight: FontWeight.w800)),
                subtitle: Text('FSSAI: ${p.fssaiNumber ?? 'Not provided'}'),
                trailing: ApprovalStatusChip(status: p.approvalStatus),
              ),
            ),
            const SizedBox(height: 12),
            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.account_balance_outlined),
                    title: const Text('Bank & UPI Details'),
                    subtitle: Text(
                      p.bankAccountNumberMasked ?? 'Not added yet',
                    ),
                    trailing: const Icon(Icons.edit_outlined),
                    onTap: () => _showBankDialog(context, ref),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.upload_file_outlined),
                    title: const Text('Submit Business Document'),
                    subtitle: Text('${p.documents.length} submitted'),
                    trailing: const Icon(Icons.add),
                    onTap: () => _showDocDialog(context, ref),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.lock_outline_rounded),
                    title: const Text('Change Password'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => _showChangePasswordDialog(context, ref),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            for (final doc in p.documents)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  title: Text(doc.docType),
                  subtitle: doc.rejectionReason != null
                      ? Text(doc.rejectionReason!,
                          style: const TextStyle(color: PartnerColors.danger))
                      : null,
                  trailing: ApprovalStatusChip(status: doc.status),
                ),
              ),
            const SizedBox(height: 20),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: PartnerColors.danger,
                side: const BorderSide(color: PartnerColors.danger),
                minimumSize: const Size.fromHeight(48),
              ),
              onPressed: () async {
                final rt = await ref.read(partnerTokensProvider).getRefresh();
                try {
                  await ref.read(partnerApiProvider).post('/auth/logout', data: {
                    if (rt != null) 'refreshToken': rt,
                  });
                } catch (_) {}
                await ref.read(partnerTokensProvider).clear();
                ref.read(partnerAuthProvider.notifier).state = false;
                if (context.mounted) context.go('/');
              },
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Logout'),
            ),
          ],
        ),
      ),
    );
  }
}
