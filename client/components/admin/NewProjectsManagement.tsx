import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import NPCategoriesManagement from "./NPCategoriesManagement";
import NPSubcategoriesManagement from "./NPSubcategoriesManagement";
import NPBannersManagement from "./NPBannersManagement";
import { Layers, List, Image as ImageIcon } from "lucide-react";

interface Props {
  activeTab?: string;
}

export default function NewProjectsManagement({
  activeTab: initial = "categories",
}: Props) {
  const [activeTab, setActiveTab] = useState(initial);
  useEffect(() => setActiveTab(initial), [initial]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          New Projects Management
        </h1>
        <p className="text-gray-600">
          Manage New Projects categories, subcategories and banners
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="categories" className="flex items-center">
            <Layers className="h-4 w-4 mr-2" /> Categories
          </TabsTrigger>
          <TabsTrigger value="subcategories" className="flex items-center">
            <List className="h-4 w-4 mr-2" /> Subcategories
          </TabsTrigger>
          <TabsTrigger value="banners" className="flex items-center">
            <ImageIcon className="h-4 w-4 mr-2" /> Banners
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="mt-6">
          <NPCategoriesManagement />
        </TabsContent>

        <TabsContent value="subcategories" className="mt-6">
          <NPSubcategoriesManagement />
        </TabsContent>

        <TabsContent value="banners" className="mt-6">
          <NPBannersManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
}
