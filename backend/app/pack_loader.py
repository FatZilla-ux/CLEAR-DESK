"""Loads and validates JSON rule packs and approved message catalogs from packs/."""

from __future__ import annotations

import json
from pathlib import Path

from .schemas import LoadedPack, MessageCatalogEntry, PackDefinition, SchemeRecord


class PackLoadError(RuntimeError):
    """Raised when a pack directory fails schema or reference validation."""


class PackRegistry:
    """In-memory read-only registry of validated rule packs."""

    def __init__(self, packs_dir: Path) -> None:
        self.packs_dir = packs_dir
        self._packs: dict[str, LoadedPack] = {}
        self._all_messages: dict[str, MessageCatalogEntry] = {}
        self.reload()

    def reload(self) -> None:
        loaded: dict[str, LoadedPack] = {}
        messages_index: dict[str, MessageCatalogEntry] = {}

        if not self.packs_dir.exists():
            raise PackLoadError(f"Packs directory does not exist: {self.packs_dir}")

        for pack_dir in sorted(p for p in self.packs_dir.iterdir() if p.is_dir()):
            pack_file = pack_dir / "pack.json"
            if not pack_file.exists():
                continue

            pack_def = PackDefinition.model_validate_json(pack_file.read_text(encoding="utf-8"))
            if pack_def.pack_id in loaded:
                raise PackLoadError(f"Duplicate pack_id '{pack_def.pack_id}'.")

            pack_messages: dict[str, MessageCatalogEntry] = {}
            messages_file = pack_dir / "messages.json"
            if messages_file.exists():
                raw_messages = json.loads(messages_file.read_text(encoding="utf-8"))
                for item in raw_messages:
                    entry = MessageCatalogEntry.model_validate(item)
                    if entry.message_id in pack_messages:
                        raise PackLoadError(
                            f"Duplicate message_id '{entry.message_id}' in pack '{pack_def.pack_id}'."
                        )
                    pack_messages[entry.message_id] = entry
                    if entry.message_id in messages_index:
                        raise PackLoadError(
                            f"Global duplicate message_id '{entry.message_id}'."
                        )
                    messages_index[entry.message_id] = entry

            schemes: list[SchemeRecord] = []
            seen_schemes: set[str] = set()
            for rel_path in pack_def.scheme_files:
                scheme_path = (pack_dir / rel_path).resolve()
                if not str(scheme_path).startswith(str(pack_dir.resolve())):
                    raise PackLoadError(
                        f"Scheme path '{rel_path}' escapes pack directory '{pack_dir}'."
                    )
                if not scheme_path.exists():
                    raise PackLoadError(
                        f"Scheme file '{rel_path}' not found for pack '{pack_def.pack_id}'."
                    )
                scheme = SchemeRecord.model_validate_json(scheme_path.read_text(encoding="utf-8"))
                if scheme.scheme_id in seen_schemes:
                    raise PackLoadError(
                        f"Duplicate scheme_id '{scheme.scheme_id}' in pack '{pack_def.pack_id}'."
                    )
                seen_schemes.add(scheme.scheme_id)
                schemes.append(scheme)

            loaded[pack_def.pack_id] = LoadedPack(
                pack=pack_def,
                schemes=schemes,
                messages=pack_messages,
            )

        self._packs = loaded
        self._all_messages = messages_index

    def list_packs(self) -> list[LoadedPack]:
        return list(self._packs.values())

    def get_pack(self, pack_id: str) -> LoadedPack | None:
        return self._packs.get(pack_id)

    def get_message(self, message_id: str) -> MessageCatalogEntry | None:
        return self._all_messages.get(message_id)

    @property
    def pack_count(self) -> int:
        return len(self._packs)
