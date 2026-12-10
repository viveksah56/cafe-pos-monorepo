import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/audit/data/models/audit_log.dart';

class AuditPage extends StatefulWidget {
  const AuditPage({super.key, required this.api});
  final CafeApi api;

  @override
  State<AuditPage> createState() => _AuditPageState();
}

class _AuditPageState extends State<AuditPage> {
  late Future<(List<AuditLogEntry>, String?)> _logs;
  final _pages = <String>[];
  String? _outcome;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _logs = widget.api.auditPage();
  }

  void _reload() {
    setState(() {
      _logs = widget.api.auditPage(
        outcome: _outcome,
        query: _search,
        cursor: _pages.lastOrNull,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Audit log')),
      body: ScreenList(
        children: [
          Wrap(
            spacing: 8,
            children: [
              for (final item in <String?>[null, 'success', 'denied', 'failed'])
                ChoiceChip(
                  label: Text(item ?? 'All'),
                  selected: _outcome == item,
                  onSelected: (_) {
                    _outcome = item;
                    _pages.clear();
                    _reload();
                  },
                ),
            ],
          ),
          const SizedBox(height: 12),
          TextField(
            decoration: const InputDecoration(
              labelText: 'Search action, email, IP, or ref',
              prefixIcon: Icon(Icons.search_rounded),
            ),
            onSubmitted: (value) {
              _search = value;
              _pages.clear();
              _reload();
            },
          ),
          const SizedBox(height: 16),
          AsyncPanel(
            future: _logs,
            retry: _reload,
            builder: (page) {
              final (entries, next) = page;
              if (entries.isEmpty) {
                return const MessagePanel(
                  icon: Icons.verified_user_outlined,
                  message: 'No matching audit events.',
                );
              }
              return SurfacePanel(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    for (final (index, entry) in entries.indexed) ...[
                      if (index > 0)
                        const Divider(height: 1, indent: 16, endIndent: 16),
                      ListTile(
                        leading: Icon(
                          entry.outcome == 'denied'
                              ? Icons.gpp_bad_outlined
                              : entry.outcome == 'failed'
                              ? Icons.warning_amber_rounded
                              : Icons.verified_user_outlined,
                        ),
                        title: Text('${entry.action} · ${entry.outcome}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => showDialog<void>(
                          context: context,
                          builder: (dialogContext) => AlertDialog(
                            title: Text(entry.action),
                            scrollable: true,
                            content: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              spacing: 8,
                              children: [
                                Text('Outcome · ${entry.outcome}'),
                                Text('Recorded · ${entry.createdAt.toLocal()}'),
                                if (entry.outletSlug case final outlet?)
                                  SelectableText('Outlet · $outlet'),
                                if (entry.requiredPermission
                                    case final permission?)
                                  SelectableText('Permission · $permission'),
                                if (entry.targetSlug case final target?)
                                  SelectableText('Target · $target'),
                                if (entry.requestRef case final ref?)
                                  SelectableText('Request reference · $ref'),
                              ],
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(dialogContext),
                                child: const Text('Done'),
                              ),
                            ],
                          ),
                        ),
                        subtitle: Text(
                          [
                            entry.actorEmail ??
                                entry.deviceSlug ??
                                entry.actorType,
                            if (entry.actorRoleSlug != null)
                              entry.actorRoleSlug!,
                            if (entry.deviceOs != null ||
                                entry.deviceBrowser != null)
                              [
                                entry.deviceOs,
                                entry.deviceBrowser,
                              ].whereType<String>().join(' '),
                            if (entry.ipAddress != null) entry.ipAddress!,
                          ].join(' · '),
                        ),
                      ),
                    ],
                    if (_pages.isNotEmpty || next != null)
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Wrap(
                          spacing: 8,
                          children: [
                            if (_pages.isNotEmpty)
                              TextButton(
                                onPressed: () {
                                  _pages.removeLast();
                                  _reload();
                                },
                                child: const Text('Previous events'),
                              ),
                            if (next != null)
                              TextButton(
                                onPressed: () {
                                  _pages.add(next);
                                  _reload();
                                },
                                child: const Text('Next events'),
                              ),
                          ],
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
